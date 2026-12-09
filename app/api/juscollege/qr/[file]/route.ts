import QRCode from "qrcode";
import { looksLikeToken } from "@/lib/juscollege/db";
import { scanUrl } from "@/lib/juscollege/studentEmail";

/**
 * PNG of a registration's QR code, for the confirmation email.
 * Draws the code for whatever token it is given; it never looks anything up, so
 * it reveals nothing. The token itself is the secret and is already in the email.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const token = file.replace(/\.png$/i, "");
  if (!looksLikeToken(token)) return new Response("Not found", { status: 404 });

  const png = await QRCode.toBuffer(scanUrl(token), {
    type: "png",
    errorCorrectionLevel: "M",
    margin: 2,
    width: 440,
    color: { dark: "#000000", light: "#ffffff" },
  });

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
