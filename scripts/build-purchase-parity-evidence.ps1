param(
    [string]$Root = "artifacts/redesign/parity"
)

$source = @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class PurchaseParityEvidence {
    public static double[] Build(string paperPath, string actualPath, string overlayPath, string diffPath) {
        using (var paper = new Bitmap(paperPath))
        using (var actual = new Bitmap(actualPath))
        using (var overlay = new Bitmap(paper.Width, paper.Height, PixelFormat.Format32bppArgb))
        using (var diff = new Bitmap(paper.Width, paper.Height, PixelFormat.Format32bppArgb)) {
            if (paper.Width != actual.Width || paper.Height != actual.Height) {
                throw new InvalidOperationException(String.Format("Image size mismatch: paper={0}x{1}, actual={2}x{3}", paper.Width, paper.Height, actual.Width, actual.Height));
            }

            var rect = new Rectangle(0, 0, paper.Width, paper.Height);
            var pData = paper.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            var aData = actual.LockBits(rect, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
            var oData = overlay.LockBits(rect, ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
            var dData = diff.LockBits(rect, ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
            int bytes = Math.Abs(pData.Stride) * paper.Height;
            var p = new byte[bytes];
            var a = new byte[bytes];
            var o = new byte[bytes];
            var d = new byte[bytes];
            Marshal.Copy(pData.Scan0, p, 0, bytes);
            Marshal.Copy(aData.Scan0, a, 0, bytes);

            long changed = 0;
            long absolute = 0;
            long pixels = (long)paper.Width * paper.Height;
            for (int i = 0; i < bytes; i += 4) {
                int db = Math.Abs(p[i] - a[i]);
                int dg = Math.Abs(p[i + 1] - a[i + 1]);
                int dr = Math.Abs(p[i + 2] - a[i + 2]);
                absolute += db + dg + dr;
                if (Math.Max(db, Math.Max(dg, dr)) > 24) changed++;
                o[i] = (byte)((p[i] + a[i]) / 2);
                o[i + 1] = (byte)((p[i + 1] + a[i + 1]) / 2);
                o[i + 2] = (byte)((p[i + 2] + a[i + 2]) / 2);
                o[i + 3] = 255;
                d[i] = (byte)Math.Min(255, db * 4);
                d[i + 1] = (byte)Math.Min(255, dg * 4);
                d[i + 2] = (byte)Math.Min(255, dr * 4);
                d[i + 3] = 255;
            }

            Marshal.Copy(o, 0, oData.Scan0, bytes);
            Marshal.Copy(d, 0, dData.Scan0, bytes);
            paper.UnlockBits(pData);
            actual.UnlockBits(aData);
            overlay.UnlockBits(oData);
            diff.UnlockBits(dData);
            overlay.Save(overlayPath, ImageFormat.Png);
            diff.Save(diffPath, ImageFormat.Png);

            return new double[] {
                paper.Width,
                paper.Height,
                Math.Round(changed * 100.0 / pixels, 3),
                Math.Round(absolute * 100.0 / (pixels * 3.0 * 255.0), 3),
                24
            };
        }
    }
}
"@

Add-Type -TypeDefinition $source -ReferencedAssemblies @('System.Drawing')

$cases = @(
    @{ id = '149R-0'; artboard = '3.01 Purchase Cart 1440'; notes = @('Paper geometry applied to purchase heading, inline steps, 840/416 composition, totals and benefits.', 'Runtime product name, image and price intentionally come from local WooCommerce fixture.'); files = @('page-cart.php','woocommerce/cart/cart.php','woocommerce/cart/cart-totals.php','assets/css/cart.css') },
    @{ id = '14FL-0'; artboard = '3.01 Purchase Cart 390'; notes = @('Mobile inline steps, compact quantity, coupon, continue-shopping action, totals and benefits follow Paper.', 'Runtime product name, image and price intentionally come from local WooCommerce fixture.'); files = @('page-cart.php','woocommerce/cart/cart.php','woocommerce/cart/cart-totals.php','assets/css/cart.css') },
    @{ id = '14PT-0'; artboard = '3.03 Guest Checkout 1440'; notes = @('Panel spacing, 840/416 grid, 46px fields, order summary and action placement follow Paper.', 'The local safe test gateway copy differs from the production gateway copy shown in Paper; no payment was submitted.'); files = @('page-checkout.php','woocommerce/checkout/form-checkout.php','assets/css/cart.css') },
    @{ id = '14V5-0'; artboard = '3.03 Guest Checkout 390'; notes = @('Mobile heading copy, inline steps, stacked panels, payment note, summary and actions follow Paper.', 'The local safe test gateway copy wraps to more lines than the production gateway copy shown in Paper; no payment was submitted.'); files = @('page-checkout.php','woocommerce/checkout/form-checkout.php','assets/css/cart.css') }
)

foreach ($case in $cases) {
    $directory = Join-Path $Root $case.id
    $paper = Join-Path $directory 'paper.png'
    $actual = Join-Path $directory 'actual.png'
    $overlay = Join-Path $directory 'overlay.png'
    $diff = Join-Path $directory 'diff.png'
    $values = [PurchaseParityEvidence]::Build($paper, $actual, $overlay, $diff)
    $metrics = [ordered]@{
        width = [int]$values[0]
        height = [int]$values[1]
        changedPixelPercent = $values[2]
        normalizedMeanAbsoluteError = $values[3]
        threshold = [int]$values[4]
    }
    $result = [ordered]@{
        paperId = $case.id
        artboard = $case.artboard
        status = 'reviewed'
        metrics = $metrics
        evidence = [ordered]@{
            paper = 'paper.png'
            actual = 'actual.png'
            overlay = 'overlay.png'
            diff = 'diff.png'
        }
        notes = $case.notes
        changedFiles = $case.files
        safety = 'Local fixture only; order placement and payment submission were not executed.'
    }
    $json = $result | ConvertTo-Json -Depth 6
    Set-Content -LiteralPath (Join-Path $directory 'result.json') -Value $json -Encoding utf8
}
