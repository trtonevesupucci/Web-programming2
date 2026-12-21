<?php

class ErrorMiddleware
{
    public function handle(Throwable $e)
    {
        $code = $e->getCode();
        if ($e instanceof HttpException && $code >= 400 && $code < 600) {
            if ($code === 401 || $code === 403) {
                Logger::error(Logger::requestLine($code) . ' ' . $e->getMessage());
            }
            Flight::halt($code, json_encode(['error' => $e->getMessage()]));
        }

        Logger::error(
            Logger::requestLine(500) . ' ' . get_class($e) . ': ' . $e->getMessage()
            . ' (' . basename($e->getFile()) . ':' . $e->getLine() . ')'
        );
        Flight::halt(500, json_encode(['error' => 'Internal server error']));
    }

    public function notFound()
    {
        Flight::halt(404, json_encode(['error' => 'Route not found']));
    }
}
