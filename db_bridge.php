<?php
require_once __DIR__ . '/app/Data/MapsStore.php';
function maps_db(){return MapsDatabaseConnection::get();}
function maps_read($path){
    if (!MapsStore::supports($path)) return file_get_contents($path);
    return json_encode(MapsStore::read($path), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
}
function maps_write($path,$contents,$flags=0){
    if (!MapsStore::supports($path)) return file_put_contents($path,$contents,$flags);
    $data=json_decode((string)$contents,true);
    return is_array($data) && MapsStore::write($path,$data);
}
function maps_sync_requests(array $rows): bool {return MapsStore::write('volunteer_requests.json',$rows);}
function maps_write_requests_json($path,array $rows): bool {return MapsStore::write($path,$rows);}
function maps_sync_named(string $table,array $rows): bool {
    $file=['chat_messages'=>'chat_messages.json','volunteer_reviews'=>'volunteer_reviews.json'][$table]??null;
    return $file!==null && MapsStore::write($file,$rows);
}
function maps_write_named_json($path,array $rows,string $table): bool {return maps_sync_named($table,$rows);}
function maps_delete_request_row($path,array $rows,string $id): bool {return MapsStore::write($path,$rows);}
