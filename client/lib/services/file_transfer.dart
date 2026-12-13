import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:mime/mime.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';

import 'api.dart';

class PendingTransfer {
  PendingTransfer({
    required this.bytes,
    required this.filename,
    this.contentType,
    this.isText = false,
    this.textContent,
  });

  final Uint8List bytes;
  final String filename;
  final String? contentType;
  final bool isText;
  final String? textContent;

  int get size => isText ? utf8ByteLen(textContent) : bytes.length;

  static int utf8ByteLen(String? s) {
    if (s == null) return 0;
    return s.length; // display approx; upload uses real string
  }
}

/// 下载到本地缓存，供「分享」与「在访达中显示」使用
class FileTransferService {
  FileTransferService(this.api);
  final ClipApi api;

  Future<File> downloadToCache({
    required String filename,
    required String remoteUrl,
  }) async {
    final dir = await getTemporaryDirectory();
    final safe = p.basename(filename).replaceAll(RegExp(r'[^\w.\-\u4e00-\u9fff]+'), '_');
    // 缓存文件直接用原始文件名（iOS 分享面板显示的就是这个文件名，不应带 clip_ 前缀）；
    // 同名冲突时追加序号，避免覆盖未清理的旧缓存。
    var name = safe;
    var out = File(p.join(dir.path, name));
    var n = 1;
    while (out.existsSync()) {
      final dot = safe.lastIndexOf('.');
      final stem = dot > 0 ? safe.substring(0, dot) : safe;
      final ext = dot > 0 ? safe.substring(dot) : '';
      name = '$stem ($n)$ext';
      out = File(p.join(dir.path, name));
      n++;
    }
    final headers = <String, String>{};
    if (api.token != null) headers['Authorization'] = 'Bearer ${api.token}';
    final r = await http.get(Uri.parse(remoteUrl), headers: headers);
    if (r.statusCode < 200 || r.statusCode >= 300) {
      throw Exception('下载失败 (${r.statusCode})');
    }
    await out.writeAsBytes(r.bodyBytes, flush: true);
    return out;
  }

  Future<void> shareText(String text) async {
    await Share.share(text, subject: '剪贴板');
  }

  Future<void> shareFile(File file, {String? text}) async {
    await Share.shareXFiles(
      [XFile(file.path)],
      text: text,
      subject: p.basename(file.path),
    );
  }

  static const _openCh = MethodChannel('clipboard/open_with');

  /// iOS / Android 支持「用其他应用打开」（含 Android 安装 APK）
  static bool get supportsOpenWith => !kIsWeb && (Platform.isIOS || Platform.isAndroid);

  /// iOS：系统「用其他应用打开」菜单（UIDocumentInteractionController，CAD 等文档类 App 会出现在这里）；
  /// Android：ACTION_VIEW 选择器，APK 直接调起系统安装器（首次需允许「安装未知应用」）。
  /// 返回 null 表示已调起；否则为给用户看的提示。
  Future<String?> openWith(File file) async {
    if (!supportsOpenWith) {
      await revealOrOpen(file);
      return null;
    }
    final name = p.basename(file.path);
    final mime = guessMime(name) ?? 'application/octet-stream';
    final r = await _openCh.invokeMapMethod<String, dynamic>('open', {'path': file.path, 'mime': mime});
    switch (r?['status']) {
      case 'ok':
        return null;
      case 'need_install_permission':
        return '请在刚打开的设置里允许「剪贴板」安装未知应用，返回后再点一次「安装」';
      case 'no_app':
        await shareFile(file);
        return '没有可以打开 .${p.extension(name).replaceFirst('.', '')} 的应用，已改用系统分享';
      default:
        return '打开失败：${r?['message'] ?? '未知错误'}';
    }
  }

  static bool isApk(String? filename) => filename != null && filename.toLowerCase().endsWith('.apk');

  /// macOS：在访达中显示；iOS / Android：用其他应用打开
  Future<void> revealOrOpen(File file) async {
    if (!kIsWeb && Platform.isMacOS) {
      await Process.run('open', ['-R', file.path]);
      return;
    }
    if (supportsOpenWith) {
      await openWith(file);
      return;
    }
    try {
      await Process.run('xdg-open', [file.path]);
    } catch (_) {}
  }

  static String? guessMime(String filename, [Uint8List? bytes]) {
    final ext = p.extension(filename).toLowerCase();
    if (ext == '.apk') return 'application/vnd.android.package-archive';
    if (ext == '.dwg') return 'image/vnd.dwg';
    if (ext == '.dxf') return 'image/vnd.dxf';
    return lookupMimeType(filename, headerBytes: bytes);
  }

  static PendingTransfer fromText(String text) {
    return PendingTransfer(
      bytes: Uint8List(0),
      filename: 'note.txt',
      contentType: 'text/plain',
      isText: true,
      textContent: text,
    );
  }

  static PendingTransfer fromBytes(Uint8List bytes, String filename, {String? contentType}) {
    return PendingTransfer(
      bytes: bytes,
      filename: filename,
      contentType: contentType ?? guessMime(filename, bytes),
    );
  }
}
