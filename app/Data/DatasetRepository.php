<?php
declare(strict_types=1);

final class MapsDatasetRepository
{
    private const DATASETS = [
        'places' => ['table' => 'places', 'key' => 'id', 'associative' => false],
        'categories' => ['table' => 'categories', 'key' => 'id', 'associative' => false],
        'config' => ['table' => 'site_config', 'key' => 'config_key', 'associative' => true],
    ];

    public function has(string $dataset): bool
    {
        return isset(self::DATASETS[$dataset]);
    }

    public function fetch(string $dataset): array
    {
        if (!$this->has($dataset)) {
            throw new InvalidArgumentException('Invalid dataset');
        }

        $definition = self::DATASETS[$dataset];
        $table = $definition['table'];
        $key = $definition['key'];
        $order = $table === 'places' ? ' ORDER BY CAST(id AS UNSIGNED), id' : '';
        $statement = MapsDatabaseConnection::get()->query(
            "SELECT {$key}, payload FROM {$table} WHERE active = 1{$order}"
        );

        $result = [];
        foreach ($statement->fetchAll() as $row) {
            $value = json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR);
            if ($definition['associative']) {
                $result[$row[$key]] = $value;
            } else {
                $result[] = $value;
            }
        }

        return $result;
    }
}
