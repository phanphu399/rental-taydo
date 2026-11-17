/**
 * Lỗi nghiệp vụ có mã ổn định — dùng chung cho filter và service.
 * Không bao giờ chứa stack, tên bảng hay câu SQL (AGENTS.md mục 4.4).
 */
export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status = 400,
    public readonly details: Record<string, unknown> | null = null,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export const DomainErrors = {
  notFound(resource: string): DomainError {
    return new DomainError(
      `${resource.toUpperCase()}_NOT_FOUND`,
      `Không tìm thấy ${resource.toLowerCase()}`,
      404,
    );
  },
  forbidden(code: string, message: string): DomainError {
    return new DomainError(code, message, 403);
  },
  validation(
    code: string,
    message: string,
    details: Record<string, unknown> | null = null,
  ): DomainError {
    return new DomainError(code, message, 422, details);
  },
} as const;
