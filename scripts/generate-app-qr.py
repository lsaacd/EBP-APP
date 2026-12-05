"""Generate reusable App Store & Smart Router QR artwork. Requires qrcode[pil]."""
from pathlib import Path

import qrcode
from qrcode.image.styledpil import StyledPilImage
from qrcode.image.styles.colormasks import SolidFillColorMask
from qrcode.image.styles.moduledrawers.pil import CircleModuleDrawer, SquareModuleDrawer

APP_STORE_URL = "https://apps.apple.com/app/id6794435414"
SMART_ROUTER_URL = "https://himnarioebp.com/app/?go=1"
OUTPUT = Path(__file__).resolve().parents[1] / "docs" / "downloads"


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    branded_qr = qrcode.QRCode(
        error_correction=qrcode.constants.ERROR_CORRECT_H, box_size=24, border=4
    )
    branded_qr.add_data(APP_STORE_URL)
    branded_qr.make(fit=True)
    branded = branded_qr.make_image(
        image_factory=StyledPilImage,
        module_drawer=CircleModuleDrawer(),
        eye_drawer=SquareModuleDrawer(),
        embedded_image_path=str(OUTPUT / "ebp-app-icon.png"),
        embedded_image_ratio=0.18,
    ).get_image().convert("RGB")
    branded.save(OUTPUT / "ebp-app-store-qr-branded.png")

    dark = branded_qr.make_image(
        image_factory=StyledPilImage,
        module_drawer=CircleModuleDrawer(),
        eye_drawer=SquareModuleDrawer(),
        embedded_image_path=str(OUTPUT / "ebp-app-icon-dark.png"),
        embedded_image_ratio=0.18,
    ).get_image().convert("RGB")
    dark.save(OUTPUT / "ebp-app-store-qr-branded-dark.png")

    # Smart Instant Router QR: iPhones/iPads jump directly to App Store; Android stays on /app/ Play Store guide
    smart_qr = qrcode.QRCode(
        error_correction=qrcode.constants.ERROR_CORRECT_H, box_size=20, border=3
    )
    smart_qr.add_data(SMART_ROUTER_URL)
    smart_qr.make(fit=True)
    smart = smart_qr.make_image(
        image_factory=StyledPilImage,
        module_drawer=CircleModuleDrawer(),
        eye_drawer=SquareModuleDrawer(),
        embedded_image_path=str(OUTPUT / "ebp-app-icon.png"),
        embedded_image_ratio=0.18,
    ).get_image().convert("RGB")
    smart.save(OUTPUT / "ebp-smart-app-qr.png")

    smart_dark = smart_qr.make_image(
        image_factory=StyledPilImage,
        module_drawer=CircleModuleDrawer(),
        eye_drawer=SquareModuleDrawer(),
        color_mask=SolidFillColorMask(
            back_color=(20, 18, 18),
            front_color=(252, 249, 242),
        ),
        embedded_image_path=str(OUTPUT / "ebp-app-icon-dark.png"),
        embedded_image_ratio=0.18,
    ).get_image().convert("RGB")
    smart_dark.save(OUTPUT / "ebp-smart-app-qr-dark.png")

    print(f"Direct App Store QR: {APP_STORE_URL} ({branded.size[0]}x{branded.size[1]})")
    print(f"Smart Instant Router QR (light): {SMART_ROUTER_URL} ({smart.size[0]}x{smart.size[1]})")
    print(f"Smart Instant Router QR (dark):  {SMART_ROUTER_URL} ({smart_dark.size[0]}x{smart_dark.size[1]})")


if __name__ == "__main__":
    main()
