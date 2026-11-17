import { Injectable } from '@nestjs/common';
import { hash as argon2Hash, verify as argon2Verify } from '@node-rs/argon2';

/** Argon2id = 2 (xem ghi chú Phase 1: `Algorithm` là ambient const enum). */
const ARGON2ID = 2;

const HASH_OPTIONS = {
  algorithm: ARGON2ID,
  memoryCost: 65_536,
  timeCost: 3,
  parallelism: 1,
} as const;

@Injectable()
export class PasswordService {
  private dummyHash: Promise<string> | null = null;

  async hash(password: string): Promise<string> {
    return argon2Hash(password, HASH_OPTIONS);
  }

  async verify(passwordHash: string, password: string): Promise<boolean> {
    try {
      return await argon2Verify(passwordHash, password);
    } catch {
      return false;
    }
  }

  /**
   * Đối chiếu mật khẩu với hash giả khi email không tồn tại, để thời gian phản hồi
   * không tiết lộ tài khoản có tồn tại hay không (chống enumeration).
   */
  async burnEqualTime(password: string): Promise<void> {
    if (this.dummyHash === null) {
      this.dummyHash = argon2Hash('dummy-password-for-timing-equalization', HASH_OPTIONS);
    }
    const hash = await this.dummyHash;
    await this.verify(hash, password);
  }
}
