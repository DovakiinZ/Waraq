class LessonBlock {
  final String id;
  final String lessonId;
  final String? sectionId;
  final String type;
  final String? titleAr;
  final String? titleEn;
  final String? contentAr;
  final String? contentEn;
  final String? url;
  final int sortOrder;
  final bool isPublished;

  const LessonBlock({
    required this.id,
    required this.lessonId,
    this.sectionId,
    required this.type,
    this.titleAr,
    this.titleEn,
    this.contentAr,
    this.contentEn,
    this.url,
    this.sortOrder = 0,
    this.isPublished = true,
  });

  factory LessonBlock.fromJson(Map<String, dynamic> json) => LessonBlock(
    id: json['id'] as String? ?? '',
    lessonId: json['lesson_id'] as String? ?? '',
    sectionId: json['section_id'] as String?,
    type: json['type'] as String? ?? 'rich_text',
    titleAr: json['title_ar'] as String?,
    titleEn: json['title_en'] as String?,
    contentAr: json['content_ar'] as String?,
    contentEn: json['content_en'] as String?,
    url: json['url'] as String?,
    sortOrder: json['sort_order'] as int? ?? 0,
    isPublished: json['is_published'] as bool? ?? true,
  );

  /// The same block pointing at a different URL (or none). Used by offline
  /// lessons: a saved picture points at its file on the phone, and a video
  /// loses its URL.
  LessonBlock copyWithUrl(String? newUrl) => LessonBlock(
        id: id,
        lessonId: lessonId,
        sectionId: sectionId,
        type: type,
        titleAr: titleAr,
        titleEn: titleEn,
        contentAr: contentAr,
        contentEn: contentEn,
        url: newUrl,
        sortOrder: sortOrder,
        isPublished: isPublished,
      );

  /// Same keys as [LessonBlock.fromJson] reads, so the two round-trip.
  Map<String, dynamic> toJson() => {
        'id': id,
        'lesson_id': lessonId,
        'section_id': sectionId,
        'type': type,
        'title_ar': titleAr,
        'title_en': titleEn,
        'content_ar': contentAr,
        'content_en': contentEn,
        'url': url,
        'sort_order': sortOrder,
        'is_published': isPublished,
      };

  String content(String lang) =>
      lang == 'ar' ? (contentAr ?? '') : (contentEn ?? contentAr ?? '');
  String title(String lang) =>
      lang == 'ar' ? (titleAr ?? '') : (titleEn ?? titleAr ?? '');
}
