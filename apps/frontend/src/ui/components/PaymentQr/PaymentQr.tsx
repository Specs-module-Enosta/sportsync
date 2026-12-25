import { QRCodeSVG } from "qrcode.react";
import { safeQrImage } from "@/lib/matches-api";
import { isEmvcoQrPayload } from "@/lib/qr-payload";

interface PaymentQrProps {
  value: string | null | undefined;
  alt: string;
  className?: string;
}

/**
 * Hiển thị mã QR thanh toán: ảnh data-URL/HTTPS nếu máy chủ trả ảnh, hoặc vẽ
 * mã QR từ chuỗi EMVCo/VietQR mà PayOS trả về.
 */
export function PaymentQr({ value, alt, className }: PaymentQrProps) {
  const image = safeQrImage(value);
  if (image) return <img src={image} alt={alt} className={className} />;
  if (isEmvcoQrPayload(value)) {
    return (
      <QRCodeSVG
        value={value}
        level="M"
        marginSize={2}
        title={alt}
        role="img"
        aria-label={alt}
        className={className}
      />
    );
  }
  return null;
}
