<?php

class RequestLogMiddleware
{
    private $startTime;

    public function start()
    {
        $this->startTime = microtime(true);
        register_shutdown_function([$this, 'finish']);
    }

    public function finish()
    {
        $duration = round((microtime(true) - $this->startTime) * 1000);
        Logger::info(Logger::requestLine(http_response_code()) . ' ' . $duration . 'ms');
    }
}
