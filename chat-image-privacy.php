<?php
declare(strict_types=1);

function imv_chat_image_without_metadata(string $path, string $mime): string {
    $info = @getimagesize($path);
    if (!$info || $info[0] < 1 || $info[1] < 1 || $info[0] * $info[1] > 12000000 || $info['mime'] !== $mime) {
        throw new InvalidArgumentException('Invalid photo dimensions or format');
    }
    if (class_exists('Imagick')) {
        $image = new Imagick();
        try {
            $image->pingImage($path);
            if ($image->getNumberImages() > 120 || $image->getNumberImages() * $info[0] * $info[1] > 48000000) {
                throw new InvalidArgumentException('Photo animation is too large');
            }
            $image->clear();
            $image->readImage($path);
            foreach ($image as $frame) {
                if ($mime === 'image/jpeg') $frame->autoOrient();
                $frame->stripImage();
            }
            $body = $image->getImagesBlob();
            if ($body !== '') return $body;
        } finally {
            $image->clear();
        }
        throw new InvalidArgumentException('Empty processed photo');
    }

    if (!function_exists('imagecreatefromstring')) throw new RuntimeException('Image processing unavailable');
    $image = @imagecreatefromstring((string)file_get_contents($path));
    if (!$image) throw new InvalidArgumentException('Unreadable photo');
    if ($mime === 'image/jpeg' && function_exists('exif_read_data')) {
        $orientation = (int)((@exif_read_data($path))['Orientation'] ?? 1);
        if (in_array($orientation, [2, 5, 7], true)) imageflip($image, IMG_FLIP_HORIZONTAL);
        if ($orientation === 4) imageflip($image, IMG_FLIP_VERTICAL);
        $angle = [3=>180, 5=>90, 6=>-90, 7=>-90, 8=>90][$orientation] ?? 0;
        if ($angle) {
            $rotated = imagerotate($image, $angle, 0);
            if (!$rotated) throw new InvalidArgumentException('Photo orientation is unreadable');
            $image = $rotated;
        }
    }
    if ($mime === 'image/png' || $mime === 'image/webp') imagesavealpha($image, true);
    ob_start();
    try {
        $ok = match ($mime) {
            'image/jpeg' => imagejpeg($image, null, 90),
            'image/png' => imagepng($image),
            'image/gif' => imagegif($image),
            'image/webp' => imagewebp($image, null, 90),
        };
        $body = ob_get_contents();
    } finally {
        ob_end_clean();
    }
    if (!$ok || !$body) throw new InvalidArgumentException('Photo encoding failed');
    return $body;
}
