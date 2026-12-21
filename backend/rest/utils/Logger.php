<?php

class Logger
{
    public static function info($message)
    {
        self::write('info.log', 'INFO', $message);
    }

    public static function error($message)
    {
        self::write('error.log', 'ERROR', $message);
    }

    public static function requestLine($status)
    {
        $request = Flight::request();
        $user = Flight::has('user') ? Flight::get('user') : null;
        $path = parse_url($request->url, PHP_URL_PATH) ?: '/';

        return $request->method . ' ' . $path . ' ' . $status
            . ' user=' . ($user->id ?? 'guest')
            . ' role=' . ($user->role ?? 'guest');
    }

    private static function write($file, $level, $message)
    {
        $dir = Config::LOG_DIR();
        if (!is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }
        $message = str_replace(["\r", "\n"], ' ', (string) $message);
        $line = '[' . date('Y-m-d H:i:s') . '] ' . $level . ' ' . $message . PHP_EOL;
        @file_put_contents($dir . '/' . $file, $line, FILE_APPEND | LOCK_EX);
    }
}
