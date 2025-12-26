// Mock OTP Service - For development/testing without email
// In production, this would send emails via nodemailer

interface OTPData {
  email: string;
  otp: string;
  expiresAt: Date;
  attempts: number;
}

// In-memory storage for OTPs (use Redis in production)
const otpStore = new Map<string, OTPData>();

export class OTPService {
  private static readonly OTP_LENGTH = 6;
  private static readonly OTP_EXPIRY_MINUTES = parseInt(process.env.OTP_EXPIRY_MINUTES || '10');
  private static readonly MAX_ATTEMPTS = parseInt(process.env.OTP_MAX_ATTEMPTS || '3');

  /**
   * Generate a random 6-digit OTP
   */
  private static generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * Send OTP (Mock - returns OTP in response for testing)
   * In production, this would send email via nodemailer
   */
  static async sendOTP(email: string): Promise<{ otp: string; message: string }> {
    // Clean up expired OTPs
    this.cleanupExpiredOTPs();

    // Check if there's an existing OTP for this email
    const existing = otpStore.get(email);
    if (existing && existing.expiresAt > new Date()) {
      // Return existing OTP for testing
      return {
        otp: existing.otp,
        message: `OTP already sent. For testing, use OTP: ${existing.otp} (expires in ${Math.ceil((existing.expiresAt.getTime() - Date.now()) / 1000 / 60)} minutes)`
      };
    }

    // Generate new OTP
    const otp = this.generateOTP();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + this.OTP_EXPIRY_MINUTES);

    // Store OTP
    otpStore.set(email, {
      email,
      otp,
      expiresAt,
      attempts: 0
    });

    // In production, send email here
    // await sendEmail(email, otp);

    // For development: Log OTP to console and return in response
    console.log(`\n📧 MOCK OTP for ${email}: ${otp}`);
    console.log(`⏰ Expires at: ${expiresAt.toLocaleString()}\n`);

    return {
      otp, // Return OTP in response for testing
      message: `OTP sent successfully. For testing, use OTP: ${otp} (expires in ${this.OTP_EXPIRY_MINUTES} minutes)`
    };
  }

  /**
   * Verify OTP
   */
  static verifyOTP(email: string, otp: string): { valid: boolean; message: string } {
    // For development/testing: Allow test OTP "123456" to always work
    if (process.env.NODE_ENV === 'development' && otp === '123456') {
      console.log('⚠️  Using test OTP "123456" - This only works in development mode');
      // Clean up any existing OTP for this email
      otpStore.delete(email);
      return {
        valid: true,
        message: 'OTP verified successfully (test mode).'
      };
    }

    const otpData = otpStore.get(email);

    if (!otpData) {
      return {
        valid: false,
        message: 'No OTP found for this email. Please request a new OTP.'
      };
    }

    // Check if expired
    if (otpData.expiresAt < new Date()) {
      otpStore.delete(email);
      return {
        valid: false,
        message: 'OTP has expired. Please request a new OTP.'
      };
    }

    // Check attempts
    if (otpData.attempts >= this.MAX_ATTEMPTS) {
      otpStore.delete(email);
      return {
        valid: false,
        message: 'Maximum verification attempts exceeded. Please request a new OTP.'
      };
    }

    // Verify OTP
    otpData.attempts++;
    if (otpData.otp !== otp) {
      return {
        valid: false,
        message: `Invalid OTP. ${this.MAX_ATTEMPTS - otpData.attempts + 1} attempts remaining.`
      };
    }

    // OTP is valid - remove it
    otpStore.delete(email);

    return {
      valid: true,
      message: 'OTP verified successfully.'
    };
  }

  /**
   * Clean up expired OTPs
   */
  private static cleanupExpiredOTPs(): void {
    const now = new Date();
    for (const [email, data] of otpStore.entries()) {
      if (data.expiresAt < now) {
        otpStore.delete(email);
      }
    }
  }

  /**
   * Get OTP info for testing (development only)
   */
  static getOTPInfo(email: string): { otp?: string; expiresAt?: Date; attempts: number } | null {
    const otpData = otpStore.get(email);
    if (!otpData) return null;

    return {
      otp: otpData.otp, // Return OTP for testing
      expiresAt: otpData.expiresAt,
      attempts: otpData.attempts
    };
  }
}

