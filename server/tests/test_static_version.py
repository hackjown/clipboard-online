from fastapi.testclient import TestClient
from app.main import create_app, VERSION


def test_static_assets_versioned(tmp_path):
    c = TestClient(create_app(data_dir=str(tmp_path), allow_register=True))
    r = c.get("/")
    assert f"/static/app.css?v={VERSION}" in r.text
    assert f"/static/app.js?v={VERSION}" in r.text
    assert 'id="navAdmin"' in r.text
    a = c.get("/admin")
    assert f"/static/admin.js?v={VERSION}" in a.text
    s = c.get(f"/static/app.css?v={VERSION}")
    assert s.status_code == 200 and s.headers["cache-control"] == "no-cache"
