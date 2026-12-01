package com.chargeshare.notification.service;

import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.nio.charset.StandardCharsets;

@Slf4j
@Service
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.from:noreply@chargebuddy.in}")
    private String fromEmail;

    @Value("${app.mail.from-name:ChargeBuddy}")
    private String fromName;

    @Value("${app.mail.enabled:true}")
    private boolean mailEnabled;

    @Value("${spring.mail.username:}")
    private String smtpUsername;

    @Value("${spring.mail.host:smtp.gmail.com}")
    private String smtpHost;

    public EmailService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSender = mailSenderProvider.getIfAvailable();
    }

    @Async("emailExecutor")
    public void sendOtpEmailAsync(String toEmail, String otp, String recipientName) {
        sendOtpEmail(toEmail, otp, recipientName);
    }

    /**
     * Dispatch 6-digit verification OTP email to user.
     *
     * @param toEmail       destination email address
     * @param otp           6-digit numeric verification OTP
     * @param recipientName optional user full name
     * @return boolean indicating successful SMTP dispatch
     */
    public boolean sendOtpEmail(String toEmail, String otp, String recipientName) {
        if (!mailEnabled) {
            log.info("[EMAIL SERVICE] Mail sending is disabled via app.mail.enabled=false. Target: {}", toEmail);
            return false;
        }

        if (mailSender == null || !StringUtils.hasText(smtpUsername)) {
            log.warn("[EMAIL SERVICE] SMTP_USERNAME is not configured (current host: {}). Email to [{}] will not be sent over SMTP. Please add your SMTP credentials to backend/.env or application.yml.", smtpHost, toEmail);
            return false;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(
                    message,
                    MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED,
                    StandardCharsets.UTF_8.name()
            );

            String sender = StringUtils.hasText(fromName) ? fromName + " <" + fromEmail + ">" : fromEmail;
            helper.setFrom(sender);
            helper.setTo(toEmail);
            helper.setSubject("⚡ " + otp + " is your ChargeBuddy Verification Code");

            String displayName = StringUtils.hasText(recipientName) ? recipientName : "EV Community Member";
            String htmlContent = buildOtpHtmlTemplate(otp, displayName);
            String plainText = buildOtpPlainText(otp, displayName);

            helper.setText(plainText, htmlContent);

            log.info("[EMAIL SERVICE] Dispatching OTP email to [{}] via SMTP host [{}]...", toEmail, smtpHost);
            mailSender.send(message);
            log.info("[EMAIL SERVICE] Successfully delivered OTP email to [{}]!", toEmail);
            return true;
        } catch (Exception e) {
            log.error("[EMAIL SERVICE] SMTP dispatch failed for recipient [{}]: {}", toEmail, e.getMessage(), e);
            return false;
        }
    }

    private String buildOtpHtmlTemplate(String otp, String name) {
        return "<!DOCTYPE html>" +
                "<html>" +
                "<head>" +
                "<meta charset='UTF-8'>" +
                "<meta name='viewport' content='width=device-width, initial-scale=1.0'>" +
                "<style>" +
                "  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #faf7f2; margin: 0; padding: 24px; color: #1e293b; }" +
                "  .container { max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }" +
                "  .header { background: #0f172a; padding: 28px 24px; text-align: center; border-bottom: 3px solid #0d9488; }" +
                "  .header h1 { margin: 0; color: #ffffff; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }" +
                "  .header p { margin: 4px 0 0; color: #94a3b8; font-size: 13px; }" +
                "  .body { padding: 32px 28px; }" +
                "  .greeting { font-size: 16px; font-weight: 600; color: #0f172a; margin-bottom: 12px; }" +
                "  .text { font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 24px; }" +
                "  .otp-card { background: #f0fdf4; border: 2px dashed #0d9488; border-radius: 12px; padding: 20px 16px; text-align: center; margin: 24px 0; }" +
                "  .otp-label { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: #0f766e; margin-bottom: 8px; }" +
                "  .otp-code { font-size: 36px; font-weight: 900; letter-spacing: 8px; color: #0f766e; font-family: 'Courier New', Courier, monospace; display: block; }" +
                "  .expiry-notice { font-size: 13px; color: #d97706; background: #fffbeb; border: 1px solid #fde68a; padding: 10px 14px; border-radius: 8px; display: flex; align-items: center; gap: 8px; margin-bottom: 24px; }" +
                "  .security-box { background: #f8fafc; border-radius: 8px; padding: 14px; font-size: 12px; color: #64748b; line-height: 1.5; }" +
                "  .footer { background: #f1f5f9; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }" +
                "</style>" +
                "</head>" +
                "<body>" +
                "  <div class='container'>" +
                "    <div class='header'>" +
                "      <h1>⚡ ChargeBuddy</h1>" +
                "      <p>Peer-to-Peer EV Charging Community</p>" +
                "    </div>" +
                "    <div class='body'>" +
                "      <div class='greeting'>Hello " + escapeHtml(name) + ",</div>" +
                "      <div class='text'>" +
                "        Thank you for choosing ChargeBuddy. Use the verification code below to verify your email address and activate your account." +
                "      </div>" +
                "      <div class='otp-card'>" +
                "        <div class='otp-label'>Your Verification Code</div>" +
                "        <span class='otp-code'>" + escapeHtml(otp) + "</span>" +
                "      </div>" +
                "      <div class='expiry-notice'>" +
                "        ⏱️ This code is valid for <strong>10 minutes</strong>. Do not share it with anyone." +
                "      </div>" +
                "      <div class='security-box'>" +
                "        <strong>Security Tip:</strong> ChargeBuddy representatives will never contact you asking for your verification code or login PIN. If you did not request this code, you can safely disregard this email." +
                "      </div>" +
                "    </div>" +
                "    <div class='footer'>" +
                "      © 2026 ChargeBuddy Platform. All rights reserved.<br>" +
                "      Chennai EV Charging Network · Clean, Community-Powered Energy" +
                "    </div>" +
                "  </div>" +
                "</body>" +
                "</html>";
    }

    private String buildOtpPlainText(String otp, String name) {
        return "Hello " + name + ",\n\n" +
                "Your ChargeBuddy email verification code is: " + otp + "\n\n" +
                "This code will expire in 10 minutes.\n\n" +
                "If you did not request this code, please ignore this email.\n\n" +
                "— The ChargeBuddy Team";
    }

    private String escapeHtml(String text) {
        if (text == null) return "";
        return text.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}

