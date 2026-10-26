<?php
require_once dirname(__DIR__) . '/app/Data/MapsStore.php';
function manager_db(){return MapsDatabaseConnection::get();}
function manager_read_json($path){return MapsStore::read($path);}
function manager_save_json($path,$data){return is_array($data) && MapsStore::write($path,$data);}
