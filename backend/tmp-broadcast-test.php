<?php

require __DIR__.'/vendor/autoload.php';
$app = require __DIR__.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$msg = App\Models\Message::latest('id')->first();
if (! $msg) {
    echo "no messages\n";
    exit(1);
}

$recipientId = $msg->user_id === 6 ? 7 : 6;

echo 'Broadcasting message '.$msg->id.' conv '.$msg->conversation_id.' recipient '.$recipientId."\n";
echo 'REVERB_HOST='.config('broadcasting.connections.reverb.options.host')."\n";
echo 'REVERB_PORT='.config('broadcasting.connections.reverb.options.port')."\n";

try {
    broadcast(new App\Events\MessageSent($msg, $recipientId));
    echo "broadcast OK\n";
} catch (Throwable $e) {
    echo 'broadcast FAIL: '.$e->getMessage()."\n";
    exit(1);
}
