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
  conflict(code: string, message: string): DomainError {
    return new DomainError(code, message, 409);
  },
  internal(code: string, message: string): DomainError {
    return new DomainError(code, message, 500);
  },

  // --- Xác thực (docs/03 mục 20.1) ---
  unauthenticated(message = 'Vui lòng đăng nhập.'): DomainError {
    return new DomainError('UNAUTHENTICATED', message, 401);
  },
  invalidCredentials(): DomainError {
    return new DomainError('INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.', 401);
  },
  tokenExpired(): DomainError {
    return new DomainError('TOKEN_EXPIRED', 'Phiên đăng nhập đã hết hạn.', 401);
  },
  mfaRequired(): DomainError {
    return new DomainError('MFA_REQUIRED', 'Cần xác thực hai lớp.', 401);
  },
  mfaInvalid(message = 'Mã xác thực không đúng.'): DomainError {
    return new DomainError('MFA_INVALID', message, 401);
  },
  csrfInvalid(): DomainError {
    return new DomainError('CSRF_INVALID', 'Phiên không hợp lệ, vui lòng tải lại trang.', 403);
  },
  rateLimited(retryAfterSec: number): DomainError {
    return new DomainError('RATE_LIMITED', 'Bạn thao tác quá nhanh, vui lòng thử lại sau.', 429, {
      retryAfterSec,
    });
  },
  accountLocked(until: Date): DomainError {
    return new DomainError('ACCOUNT_LOCKED', 'Tài khoản tạm khóa do đăng nhập sai nhiều lần.', 423, {
      lockedUntil: until.toISOString(),
    });
  },
  accountInactive(): DomainError {
    return new DomainError('ACCOUNT_INACTIVE', 'Tài khoản đã bị vô hiệu hóa.', 403);
  },
  mfaEnrollmentRequired(): DomainError {
    return new DomainError(
      'MFA_ENROLLMENT_REQUIRED',
      'Vai trò của bạn bắt buộc bật xác thực hai lớp trước khi tiếp tục.',
      403,
    );
  },

  // --- RBAC & policy (docs/02 mục 4.4.3) ---
  provinceScopeForbidden(): DomainError {
    return new DomainError('PROVINCE_SCOPE_FORBIDDEN', 'Bạn không phụ trách tỉnh này.', 403);
  },
  userManageForbidden(message = 'Bạn không có quyền quản lý tài khoản này.'): DomainError {
    return new DomainError('USER_MANAGE_FORBIDDEN', message, 403);
  },
  invalidRole(message = 'Vai trò không hợp lệ.'): DomainError {
    return new DomainError('ROLE_INVALID', message, 422);
  },

  // --- Audit & hệ thống ---
  auditWriteFailed(): DomainError {
    return new DomainError('AUDIT_WRITE_FAILED', 'Không ghi được nhật ký kiểm toán.', 500);
  },
  publicDtoLeak(field: string): DomainError {
    return new DomainError('PUBLIC_DTO_LEAK', 'Phản hồi chứa trường nội bộ.', 500, { field });
  },

  // --- Phase 3: Nguồn cung & Kiểm duyệt (docs/01, docs/02, AGENTS.md) ---
  selfApprovalForbidden(): DomainError {
    return new DomainError(
      'SELF_APPROVAL_FORBIDDEN',
      'Người thu thập nguồn không được tự duyệt tin của chính mình (Luật 4).',
      403,
    );
  },
  dualApprovalRequired(): DomainError {
    return new DomainError(
      'DUAL_APPROVAL_REQUIRED',
      'Giao dịch chuyển nhượng từ 10 tỷ yêu cầu người duyệt thứ hai độc lập.',
      422,
    );
  },
  duplicateProperty(details: Record<string, unknown> | null = null): DomainError {
    return new DomainError(
      'DUPLICATE_PROPERTY',
      'Phát hiện tài sản nghi vấn trùng lặp trong bán kính 50m.',
      409,
      details,
    );
  },
  duplicateListingActive(): DomainError {
    return new DomainError(
      'DUPLICATE_ACTIVE_LISTING',
      'Hạng phòng này đã có tin đăng đang hoạt động (BR-03).',
      409,
    );
  },
  invalidListingStatusTransition(from: string, to: string): DomainError {
    return new DomainError(
      'INVALID_STATUS_TRANSITION',
      `Không thể chuyển trạng thái tin đăng từ ${from} sang ${to}.`,
      422,
      { from, to },
    );
  },
} as const;
