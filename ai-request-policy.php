<?php
declare(strict_types=1);

/** Keep model choice, output size and chargeable tools under server control. */
function imv_ai_payload(array $input): array {
    $contents = $input['contents'] ?? null;
    if (!is_array($contents) || !$contents || count($contents) > 32) throw new InvalidArgumentException('contents');
    $textBytes = 0;
    $images = 0;
    $cleanParts = static function ($parts) use (&$textBytes, &$images): array {
        if (!is_array($parts) || count($parts) > 12) throw new InvalidArgumentException('parts');
        $clean = [];
        foreach ($parts as $part) {
            if (!is_array($part)) throw new InvalidArgumentException('part');
            if (isset($part['text']) && is_string($part['text'])) {
                $textBytes += strlen($part['text']);
                if ($textBytes > 65536) throw new InvalidArgumentException('text_size');
                $clean[] = ['text' => $part['text']];
            } elseif (isset($part['inlineData']) && is_array($part['inlineData'])) {
                $image = $part['inlineData'];
                if (++$images > 2 || !in_array($image['mimeType'] ?? '', ['image/jpeg', 'image/png', 'image/webp'], true)
                    || !is_string($image['data'] ?? null) || strlen($image['data']) > 2800000) throw new InvalidArgumentException('image');
                $bytes = base64_decode($image['data'], true);
                if ($bytes === false || strlen($bytes) > 2 * 1024 * 1024 || (new finfo(FILEINFO_MIME_TYPE))->buffer($bytes) !== $image['mimeType']) throw new InvalidArgumentException('image');
                $clean[] = ['inlineData' => ['mimeType' => $image['mimeType'], 'data' => $image['data']]];
            } else throw new InvalidArgumentException('part_type');
        }
        return $clean;
    };
    $payload = ['contents' => []];
    foreach ($contents as $content) {
        if (!is_array($content) || !in_array($content['role'] ?? 'user', ['user', 'model'], true)) throw new InvalidArgumentException('role');
        $payload['contents'][] = ['role' => $content['role'] ?? 'user', 'parts' => $cleanParts($content['parts'] ?? null)];
    }
    if (isset($input['systemInstruction'])) $payload['systemInstruction'] = ['parts' => $cleanParts($input['systemInstruction']['parts'] ?? null)];
    $config = $input['generationConfig'] ?? [];
    if (!is_array($config)) throw new InvalidArgumentException('generation');
    $payload['generationConfig'] = ['maxOutputTokens' => 4096, 'candidateCount' => 1, 'thinkingConfig' => ['thinkingBudget' => 0]];
    if (isset($config['responseMimeType']) && in_array($config['responseMimeType'], ['application/json', 'text/plain'], true)) $payload['generationConfig']['responseMimeType'] = $config['responseMimeType'];
    if (isset($config['responseSchema']) && is_array($config['responseSchema']) && strlen(json_encode($config['responseSchema'])) <= 16000) $payload['generationConfig']['responseSchema'] = $config['responseSchema'];
    return $payload;
}

/** Return generated text only, keeping provider diagnostics out of client responses. */
function imv_ai_public_response(int $status, string|false $body): array {
    if ($status === 429) return [429, ['error' => 'upstream_rate_limit']];
    if ($status < 200 || $status >= 300 || $body === false) return [502, ['error' => 'upstream']];

    $data = json_decode($body, true);
    $parts = $data['candidates'][0]['content']['parts'] ?? null;
    if (!is_array($parts)) return [502, ['error' => 'upstream']];
    $texts = [];
    foreach ($parts as $part) {
        if (is_string($part['text'] ?? null) && empty($part['thought'])) $texts[] = ['text' => $part['text']];
    }
    if (!$texts) return [502, ['error' => 'upstream']];
    return [200, ['candidates' => [['content' => ['parts' => $texts]]]]];
}
