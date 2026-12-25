import { safeQrImage } from "./matches-api";

const EMVCO_PREFIX = "000201";

function crc16CcittFalse(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * PayOS trả `qrCode` dưới dạng chuỗi EMVCo/VietQR (ví dụ 000201...6304XXXX),
 * không phải URL ảnh. Chỉ chấp nhận chuỗi bắt đầu bằng 000201, ký tự ASCII in
 * được và có CRC16 hợp lệ ở 4 ký tự cuối sau tag 6304.
 */
export function isEmvcoQrPayload(value: string | null | undefined): value is string {
  if (typeof value !== "string") return false;
  if (value.length < 24 || value.length > 1024) return false;
  if (!value.startsWith(EMVCO_PREFIX)) return false;
  if (!/^[\x20-\x7e]+$/.test(value)) return false;
  const crcTagIndex = value.length - 8;
  if (crcTagIndex < 0 || value.slice(crcTagIndex, crcTagIndex + 4) !== "6304") return false;
  return crc16CcittFalse(value.slice(0, -4)) === value.slice(-4).toUpperCase();
}

export function hasRenderableQr(value: string | null | undefined): boolean {
  return Boolean(safeQrImage(value) || isEmvcoQrPayload(value));
}
