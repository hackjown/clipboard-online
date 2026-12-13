import 'dart:io' show Platform;

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../models/item.dart';
import '../theme/ink_theme.dart';
import 'ink.dart';

class ItemCard extends StatelessWidget {
  const ItemCard({
    super.key,
    required this.item,
    required this.onCopy,
    required this.onDelete,
    required this.onShareLink,
    required this.onSystemShare,
    required this.onFavorite,
    required this.onPin,
    required this.onOpen,
    this.onReveal,
    this.onEdit,
    this.imageUrl,
    this.headers,
  });

  final ClipItem item;
  final VoidCallback onCopy;
  final VoidCallback? onDelete;

  /// 生成分享链接与二维码
  final VoidCallback? onShareLink;

  /// 系统分享面板（微信等）
  final VoidCallback? onSystemShare;
  final VoidCallback? onFavorite;
  final VoidCallback? onPin;

  /// 打开预览 / 详情页
  final VoidCallback onOpen;

  /// 编辑文本（仅所有者的文本条目）
  final VoidCallback? onEdit;

  /// macOS：在访达中显示
  final VoidCallback? onReveal;
  final String? imageUrl;
  final Map<String, String>? headers;

  String _time(double ts) {
    final d = DateTime.fromMillisecondsSinceEpoch((ts * 1000).round());
    final diff = DateTime.now().difference(d);
    if (diff.inMinutes < 1) return '刚刚';
    if (diff.inHours < 1) return '${diff.inMinutes} 分钟前';
    if (diff.inDays < 1) return '今天 ${DateFormat('HH:mm').format(d)}';
    return DateFormat('MM-dd HH:mm').format(d);
  }

  String? _expiry() {
    if (item.expiresAt == null) return null;
    final left = item.expiresAt! - DateTime.now().millisecondsSinceEpoch / 1000;
    if (left <= 0) return '已过期';
    if (left < 3600) return '${(left / 60).ceil()} 分钟后过期';
    if (left < 86400) return '${(left / 3600).ceil()} 小时后过期';
    return '${(left / 86400).ceil()} 天后过期';
  }

  String _size(int n) {
    if (n < 1024) return '$n B';
    if (n < 1024 * 1024) return '${(n / 1024).toStringAsFixed(1)} KB';
    return '${(n / (1024 * 1024)).toStringAsFixed(1)} MB';
  }

  static bool get _isAndroid => !kIsWeb && Platform.isAndroid;

  /// Mac：在访达中显示；手机：打开方式（Android 的 APK 显示「安装」）
  String get _revealLabel {
    if (!kIsWeb && Platform.isMacOS) return '在访达中显示';
    if (_isAndroid && (item.filename ?? '').toLowerCase().endsWith('.apk')) return '安装';
    return '打开方式';
  }

  @override
  Widget build(BuildContext context) {
    final t = context.ink;
    final exp = _expiry();
    final kind = item.mediaKind;
    final looksCode = item.isText &&
        (item.looksMd || RegExp(r'[{};=<>]|^\s{2,}', multiLine: true).hasMatch(item.content ?? ''));
    return InkCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // 头部：类型胶囊 + 可见性 + 过期 + 元信息（等宽）
          Wrap(
            spacing: 6,
            runSpacing: 6,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              InkChip(item.isText ? '文本' : '文件', color: item.isText ? t.lime : t.sky),
              InkChip(item.isPublic ? '公共' : '私有', color: item.isPublic ? t.sun : t.pink),
              if (exp != null) InkChip(exp, color: t.pink),
              Text(
                [
                  _time(item.created),
                  if (item.ownerUsername != null) '@${item.ownerUsername}',
                  if (item.isFile) _size(item.size),
                ].join('  ·  '),
                style: t.monoStyle(12, color: t.muted).copyWith(height: 1.2),
              ),
            ],
          ),
          const SizedBox(height: 10),
          // 内容
          if (item.isFile && kind == MediaKind.image && imageUrl != null)
            GestureDetector(
              onTap: onOpen,
              child: Container(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: t.line, width: 2),
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: Image.network(
                    imageUrl!,
                    headers: headers,
                    height: 180,
                    width: double.infinity,
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => Container(
                      height: 80,
                      color: t.paper2,
                      alignment: Alignment.center,
                      child: Icon(Icons.broken_image_outlined, color: t.muted),
                    ),
                  ),
                ),
              ),
            )
          else if (item.isFile)
            GestureDetector(
              onTap: onOpen,
              behavior: HitTestBehavior.opaque,
              child: Row(children: [
                _FileTile(kind: kind),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(item.filename ?? '',
                        style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16, height: 1.35)),
                    const SizedBox(height: 3),
                    Text(
                      switch (kind) {
                        MediaKind.video => '视频 · 点击播放',
                        MediaKind.audio => '音频 · 点击播放',
                        MediaKind.pdf => 'PDF · 点击查看',
                        MediaKind.text => '文本文件 · 点击预览',
                        MediaKind.archive => '压缩包 · 点击查看目录',
                        MediaKind.office => 'Office 文档 · 点击预览',
                        _ => '点击查看 / 分享',
                      },
                      style: t.monoStyle(12.5, color: t.muted).copyWith(height: 1.3),
                    ),
                    if (item.note.isNotEmpty) ...[
                      const SizedBox(height: 3),
                      Text(item.note, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13, color: t.muted)),
                    ],
                  ]),
                ),
              ]),
            )
          else if (item.encrypted)
            GestureDetector(
              onTap: onOpen,
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: t.paper2,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: t.accent, width: 1.5),
                ),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  const Text('🔒 端到端加密内容', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14.5)),
                  const SizedBox(height: 3),
                  Text('服务器仅保存密文 · 点击输入口令在本地解密', style: t.monoStyle(12, color: t.muted)),
                ]),
              ),
            )
          else
            GestureDetector(
              onTap: onOpen,
              child: Container(
                width: double.infinity,
                padding: looksCode ? const EdgeInsets.fromLTRB(12, 10, 12, 10) : EdgeInsets.zero,
                decoration: looksCode
                    ? BoxDecoration(
                        color: t.paper2,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: t.ink.withValues(alpha: 0.35), width: 1.5),
                      )
                    : null,
                child: Text(
                  item.content ?? '',
                  maxLines: looksCode ? 7 : 6,
                  overflow: TextOverflow.fade,
                  style: looksCode
                      ? t.monoStyle(13.5)
                      : const TextStyle(fontSize: 15.5, height: 1.62),
                ),
              ),
            ),
          if (item.tags.isNotEmpty) ...[
            const SizedBox(height: 8),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: item.tags
                  .map((x) => Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(
                          color: t.paper2,
                          borderRadius: BorderRadius.circular(99),
                          border: Border.all(color: t.line.withValues(alpha: 0.5), width: 1.5),
                        ),
                        child: Text('#$x', style: t.monoStyle(11.5).copyWith(height: 1.2)),
                      ))
                  .toList(),
            ),
          ],
          const SizedBox(height: 12),
          // 主操作按钮：预览/复制/解密、备注/编辑、打开方式（手机上排成一行，平分宽度）
          Builder(builder: (context) {
            final hasEdit = onEdit != null && item.mine && (!item.isText || !item.encrypted);
            // 三个按钮挤一行时去掉图标，保证「备注/改名」「打开方式」文字完整显示
            final showIcon = 1 + (hasEdit ? 1 : 0) + (onReveal != null ? 1 : 0) < 3;
            IconData? ic(IconData d) => showIcon ? d : null;
            final buttons = <Widget>[
              if (item.isText && !item.encrypted)
                InkButton(label: '复制', icon: ic(Icons.copy_rounded), dense: true, block: true, onPressed: onCopy)
              else if (item.isText && item.encrypted)
                InkButton(label: '解密', icon: ic(Icons.vpn_key_outlined), dense: true, block: true, variant: InkVariant.accent, onPressed: onOpen)
              else
                InkButton(label: '预览', icon: ic(Icons.visibility_outlined), dense: true, block: true, onPressed: onOpen),
              if (hasEdit)
                InkButton(label: item.isFile ? '备注/改名' : '编辑', icon: ic(Icons.edit_outlined), dense: true, block: true, onPressed: onEdit),
              if (onReveal != null)
                InkButton(
                  label: _revealLabel,
                  icon: ic((item.filename ?? '').toLowerCase().endsWith('.apk') && _isAndroid
                      ? Icons.install_mobile_outlined
                      : Icons.open_in_new),
                  dense: true,
                  block: true,
                  onPressed: onReveal,
                ),
            ];
            return Row(children: [
              for (var k = 0; k < buttons.length; k++) ...[
                if (k > 0) const SizedBox(width: 6),
                Expanded(child: buttons[k]),
              ],
            ]);
          }),
          if (onSystemShare != null ||
              onShareLink != null ||
              onFavorite != null ||
              (onPin != null && item.mine) ||
              onDelete != null) ...[
            const SizedBox(height: 8),
            // 快捷操作栏：分享、二维码、收藏、置顶、删除（删除紧邻置顶，整行不折行）
            Wrap(
              spacing: 6,
              runSpacing: 6,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: [
                if (onSystemShare != null)
                  InkButton(label: '分享', icon: Icons.ios_share, variant: InkVariant.ink, onPressed: onSystemShare),
                if (onShareLink != null)
                  InkIconButton(
                    icon: Icons.qr_code_2,
                    color: _act(t.dark, 'share', item.hasShare),
                    tooltip: item.hasShare ? '链接 / 二维码（已开启分享）' : '链接 / 二维码',
                    onPressed: onShareLink,
                    size: 42,
                  ),
                if (onFavorite != null)
                  InkIconButton(
                    icon: item.favorite ? Icons.star_rounded : Icons.star_border_rounded,
                    color: _act(t.dark, 'star', item.favorite),
                    tooltip: '收藏',
                    onPressed: onFavorite,
                    size: 42,
                  ),
                if (onPin != null && item.mine)
                  InkIconButton(
                    icon: item.pinned ? Icons.push_pin : Icons.push_pin_outlined,
                    color: _act(t.dark, 'pin', item.pinned),
                    tooltip: '置顶',
                    onPressed: onPin,
                    size: 42,
                  ),
                if (onDelete != null)
                  InkIconButton(
                    icon: Icons.delete_outline,
                    color: t.danger,
                    tooltip: '删除',
                    onPressed: onDelete,
                    size: 42,
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

class _FileTile extends StatelessWidget {
  const _FileTile({required this.kind});
  final MediaKind kind;

  @override
  Widget build(BuildContext context) {
    final t = context.ink;
    final (icon, color) = switch (kind) {
      MediaKind.video => (Icons.play_circle_outline_rounded, t.pink),
      MediaKind.audio => (Icons.graphic_eq_rounded, t.lime),
      MediaKind.pdf => (Icons.picture_as_pdf_outlined, t.pink),
      MediaKind.text => (Icons.description_outlined, t.sun),
      MediaKind.image => (Icons.image_outlined, t.sky),
      MediaKind.archive => (Icons.folder_zip_outlined, t.lime),
      MediaKind.office => (Icons.article_outlined, t.sun),
      _ => (Icons.insert_drive_file_outlined, t.sky),
    };
    return Container(
      width: 52,
      height: 62,
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: t.line, width: 2),
        boxShadow: t.hardShadow(2),
      ),
      child: Icon(icon, size: 28, color: InkTokens.onColor),
    );
  }
}


/// 操作图标配色（只给图标上色，按钮底色 / 边框不变；与网页一致）：
/// 收藏琥珀 / 置顶珊瑚红 / 分享蓝 / 标签青绿；未激活略淡（描边图标），激活满色（实心图标）。
Color _act(bool dark, String kind, bool on) {
  const light = {'star': Color(0xFFB97F00), 'pin': Color(0xFFD9432B), 'share': Color(0xFF2C6BD1), 'tag': Color(0xFF0F8A78)};
  const darkC = {'star': Color(0xFFF5C542), 'pin': Color(0xFFFF7A5C), 'share': Color(0xFF74A9FF), 'tag': Color(0xFF38C9AE)};
  final c = (dark ? darkC : light)[kind]!;
  return on ? c : c.withValues(alpha: 0.78);
}
