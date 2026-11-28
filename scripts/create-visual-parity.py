"""Create deterministic overlay/diff evidence for a Paper-to-browser comparison."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image, ImageChops, ImageEnhance, ImageStat


def place_on_canvas(image: Image.Image, size: tuple[int, int]) -> Image.Image:
    canvas = Image.new("RGBA", size, (255, 255, 255, 255))
    canvas.alpha_composite(image.convert("RGBA"), (0, 0))
    return canvas


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("paper", type=Path)
    parser.add_argument("actual", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--paper-id", required=True)
    parser.add_argument("--url", required=True)
    parser.add_argument("--state", default="base")
    parser.add_argument("--comments", action="append", default=[])
    parser.add_argument("--changed-file", action="append", default=[])
    parser.add_argument("--finding", action="append", default=[])
    args = parser.parse_args()

    args.output.mkdir(parents=True, exist_ok=True)
    paper = Image.open(args.paper).convert("RGBA")
    actual = Image.open(args.actual).convert("RGBA")
    size = (max(paper.width, actual.width), max(paper.height, actual.height))
    paper_canvas = place_on_canvas(paper, size)
    actual_canvas = place_on_canvas(actual, size)

    paper_canvas.save(args.output / "paper.png")
    actual_canvas.save(args.output / "actual.png")
    Image.blend(paper_canvas, actual_canvas, 0.5).save(args.output / "overlay.png")

    raw_diff = ImageChops.difference(paper_canvas, actual_canvas).convert("RGB")
    ImageEnhance.Contrast(raw_diff).enhance(3).save(args.output / "diff.png")

    stat = ImageStat.Stat(raw_diff)
    mae = sum(stat.mean) / len(stat.mean)
    histogram = raw_diff.convert("L").histogram()
    differing_pixels = sum(histogram[9:])
    total_pixels = size[0] * size[1]

    result = {
        "paperId": args.paper_id,
        "url": args.url,
        "state": args.state,
        "paperSize": [paper.width, paper.height],
        "actualSize": [actual.width, actual.height],
        "comparisonCanvas": list(size),
        "comments": args.comments,
        "findings": args.finding,
        "changedFiles": args.changed_file,
        "metrics": {
            "meanAbsoluteError": round(mae, 4),
            "pixelsDifferentOverThreshold": differing_pixels,
            "differentPercentOverThreshold": round(differing_pixels * 100 / total_pixels, 4),
            "threshold": 9,
        },
    }
    (args.output / "result.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
