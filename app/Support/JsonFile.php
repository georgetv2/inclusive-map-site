<?php
declare(strict_types=1);

final class MapsJsonFile
{
    private function __construct()
    {
    }

    public static function encode(array $data): string
    {
        $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);

        if ($json === false) {
            throw new RuntimeException('JSON encoding failed');
        }

        return $json;
    }

    public static function write(string $path, array $data): bool
    {
        return file_put_contents($path, self::encode($data), LOCK_EX) !== false;
    }
}
