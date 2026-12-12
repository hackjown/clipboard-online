"""后台用户与数据管理（v0.1.23）"""
import pytest
from fastapi.testclient import TestClient
from app.main import create_app


@pytest.fixture()
def app(tmp_path):
    return create_app(data_dir=str(tmp_path), allow_register=True)


def new(app):
    return TestClient(app)


def reg(c, user, pw="demo123"):
    r = c.post("/api/register", json={"username": user, "password": pw})
    assert r.status_code == 200, r.text
    return r.json()["user"]


def test_first_user_is_admin_and_guard(app):
    a, b = new(app), new(app)
    ua = reg(a, "boss")
    ub = reg(b, "bob")
    assert ua.get("is_admin") is True and not ub.get("is_admin")
    assert a.get("/api/config").json()["user"]["is_admin"] is True
    assert b.get("/api/admin/users").status_code == 403
    assert new(app).get("/api/admin/overview").status_code == 401
    assert a.get("/admin").status_code == 200
    users = a.get("/api/admin/users").json()["users"]
    assert [u["username"] for u in users] == ["boss", "bob"]


def test_migrate_existing_users_gets_admin(tmp_path):
    import json
    from app.main import hash_password
    (tmp_path / "users.json").write_text(json.dumps([
        {"id": "u2", "username": "late", "password_hash": hash_password("demo123"), "created_at": 20},
        {"id": "u1", "username": "early", "password_hash": hash_password("demo123"), "created_at": 10},
    ]))
    c = TestClient(create_app(data_dir=str(tmp_path)))
    r = c.post("/api/login", json={"username": "early", "password": "demo123"})
    assert r.json()["user"]["is_admin"] is True


def test_disable_logout_password(app):
    a, b, b2 = new(app), new(app), new(app)
    reg(a, "boss")
    ub = reg(b, "bob")
    b2.post("/api/login", json={"username": "bob", "password": "demo123"})
    # 停用：现有会话立即失效，也不能再登录
    r = a.patch(f"/api/admin/users/{ub['id']}", json={"disabled": True})
    assert r.status_code == 200 and r.json()["user"]["disabled"] is True
    assert b.get("/api/me").json()["user"] is None
    assert b.post("/api/login", json={"username": "bob", "password": "demo123"}).status_code == 403
    a.patch(f"/api/admin/users/{ub['id']}", json={"disabled": False})
    assert b.post("/api/login", json={"username": "bob", "password": "demo123"}).status_code == 200
    # 重置密码：旧密码失效，新密码可登录
    import time; time.sleep(1.1)
    a.patch(f"/api/admin/users/{ub['id']}", json={"password": "newpass1"})
    assert b.get("/api/me").json()["user"] is None
    assert b.post("/api/login", json={"username": "bob", "password": "demo123"}).status_code == 401
    assert b.post("/api/login", json={"username": "bob", "password": "newpass1"}).status_code == 200
    assert b.get("/api/me").json()["user"]["username"] == "bob"


def test_self_protection_and_last_admin(app):
    a = new(app)
    me = reg(a, "boss")
    assert a.patch(f"/api/admin/users/{me['id']}", json={"disabled": True}).status_code == 400
    assert a.patch(f"/api/admin/users/{me['id']}", json={"is_admin": False}).status_code == 400
    assert a.delete(f"/api/admin/users/{me['id']}").status_code == 400
    # 自己改密码不会把自己踢下线
    r = a.patch(f"/api/admin/users/{me['id']}", json={"password": "another1"})
    assert r.status_code == 200
    assert a.get("/api/me").json()["user"]["username"] == "boss"


def test_promote_create_rename_delete_user(app):
    a, b = new(app), new(app)
    reg(a, "boss")
    r = a.post("/api/admin/users", json={"username": "carol", "password": "secret1"})
    assert r.status_code == 200
    cid = r.json()["user"]["id"]
    assert a.post("/api/admin/users", json={"username": "carol", "password": "secret1"}).status_code == 409
    b.post("/api/login", json={"username": "carol", "password": "secret1"})
    b.post("/content", json={"content": "carol-public", "visibility": "public", "expires_in": 0})
    b.post("/content", json={"content": "carol-private", "visibility": "private"})
    b.post("/upload_file", files={"file": ("c.txt", b"hello", "text/plain")}, data={"visibility": "private"})
    a.patch(f"/api/admin/users/{cid}", json={"is_admin": True})
    assert b.get("/api/admin/overview").status_code == 200
    a.patch(f"/api/admin/users/{cid}", json={"username": "carol2"})
    its = a.get("/api/admin/items", params={"owner": cid}).json()
    assert its["total"] == 3 and all(i["owner_username"] == "carol2" for i in its["items"])
    row = next(u for u in a.get("/api/admin/users").json()["users"] if u["id"] == cid)
    assert row["items"] == 3 and row["file_items"] == 1 and row["bytes"] > 0
    r = a.delete(f"/api/admin/users/{cid}")
    assert r.status_code == 200 and r.json()["removed_items"] == 3
    assert a.get("/api/admin/items").json()["total"] == 0
    assert list((app.state.store.uploads).iterdir()) == []


def test_admin_items_filters_delete_unshare(app):
    a, b = new(app), new(app)
    reg(a, "boss")
    reg(b, "bob")
    b.post("/content", json={"content": "hello world", "visibility": "private"})
    b.post("/content", json={"content": "pub thing", "visibility": "public", "expires_in": 0})
    allit = a.get("/api/admin/items").json()
    assert allit["total"] == 2
    assert a.get("/api/admin/items", params={"q": "hello"}).json()["total"] == 1
    assert a.get("/api/admin/items", params={"vis": "public"}).json()["total"] == 1
    priv = next(i for i in allit["items"] if i["visibility"] == "private")
    assert a.get(f"/api/admin/items/{priv['uuid']}").json()["item"]["content"] == "hello world"
    # share then revoke
    sh = b.post(f"/api/items/{priv['uuid']}/share", json={"expires_in": 3600})
    assert sh.status_code == 200, sh.text
    assert a.get("/api/admin/items", params={"status": "shared"}).json()["total"] == 1
    a.post(f"/api/admin/items/{priv['uuid']}/unshare")
    assert a.get("/api/admin/items", params={"status": "shared"}).json()["total"] == 0
    # trash + purge
    b.post("/delete", json={"uuid": priv["uuid"]})
    assert a.get("/api/admin/items", params={"status": "trash"}).json()["total"] == 1
    assert a.post("/api/admin/maintenance", json={"action": "purge_trash"}).json()["removed"] == 1
    r = a.post("/api/admin/items/delete", json={"uuids": [i["uuid"] for i in allit["items"]]})
    assert r.json()["removed"] == 1
    ov = a.get("/api/admin/overview").json()
    assert ov["items"] == 0 and ov["users"] == 2


def test_register_toggle_and_orphans(app):
    a = new(app)
    reg(a, "boss")
    assert a.put("/api/admin/settings", json={"register": False}).json()["register"] is False
    assert new(app).post("/api/register", json={"username": "x1", "password": "demo123"}).status_code == 403
    assert new(app).get("/api/config").json()["register"] is False
    a.put("/api/admin/settings", json={"register": True})
    assert new(app).post("/api/register", json={"username": "x1", "password": "demo123"}).status_code == 200
    (app.state.store.uploads / "stray.bin").write_bytes(b"x" * 10)
    r = a.post("/api/admin/maintenance", json={"action": "orphans"}).json()
    assert r["removed"] == 1 and r["bytes"] == 10


def test_change_own_password(app):
    a = new(app)
    reg(a, "bob")
    assert a.post("/api/account/password", json={"old_password": "nope", "new_password": "abcdef"}).status_code == 403
    assert a.post("/api/account/password", json={"old_password": "demo123", "new_password": "abcdef"}).status_code == 200
    assert a.get("/api/me").json()["user"]["username"] == "bob"
    assert new(app).post("/api/login", json={"username": "bob", "password": "abcdef"}).status_code == 200
