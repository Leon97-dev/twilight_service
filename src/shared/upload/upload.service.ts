// =================================
// ⭐️ 업로드 관련 서비스
// =================================
export const uploadService = {
  async getImageUrl(
    file: Express.Multer.File | undefined,
    baseUrl = ''
  ): Promise<string | null> {
    if (!file) return null;

    const normalizedBase =
      baseUrl && !baseUrl.startsWith('http') ? `http://${baseUrl}` : baseUrl;
    const prefix = normalizedBase ? normalizedBase.replace(/\/$/, '') : '';

    return `${prefix}/uploads/${file.filename}`;
  },
};

export default uploadService;
