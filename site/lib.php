<?php
// Didgori 1121, server part. It keeps only totals: points of every region and how often things happen.
// No names, no photos, no scores of single players. The data lies outside the public folder.
declare(strict_types=1);
const REGIONS=17;                 // 0..16, the same order as KU in game.js
const MAXP=300;                   // most points in one message
const EVENTS=['v','n','r','cold','story','fin','mini','dd','line','sh','ph','who','ch','inst','f_tiktok','f_facebook','f_instagram','f_youtube','f_telegram','f_school','f_poster','f_linkedin','f_x','f_pinterest','f_viber'];
function folder(): string {
  $d=getenv('DIDGORI_DATA') ?: dirname(__DIR__).'/didgori-data';
  if(!is_dir($d)) mkdir($d,0700,true);
  return $d;
}
function db(): PDO {
  $p=new PDO('sqlite:'.folder().'/g.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_NUM]);
  $p->exec('PRAGMA busy_timeout=3000');
  if((int)$p->query('PRAGMA user_version')->fetchColumn()<1){
    $p->exec('PRAGMA journal_mode=WAL');
    $p->exec('CREATE TABLE IF NOT EXISTS wk(w INTEGER,r INTEGER,s INTEGER NOT NULL,PRIMARY KEY(w,r)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS rg(r INTEGER PRIMARY KEY,n INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS cnt(d TEXT,k TEXT,n INTEGER NOT NULL,PRIMARY KEY(d,k)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS lim(h TEXT,t INTEGER,n INTEGER NOT NULL,p INTEGER NOT NULL,PRIMARY KEY(h,t)) WITHOUT ROWID;
      PRAGMA user_version=1');
  }
  $p->exec('PRAGMA synchronous=NORMAL');
  return $p;
}
// a secret made on the server the first time; it is not in the code
function secret(string $n): string {
  $f=folder()."/$n.key";
  if(!is_file($f)){file_put_contents($f,bin2hex(random_bytes(16)),LOCK_EX);chmod($f,0600);}
  return trim((string)file_get_contents($f));
}
function day(int $t=0): string {return gmdate('Y-m-d',($t?:time())+4*3600);}          // Tbilisi time
function week(int $t=0): int {return intdiv(($t?:time())+4*3600+3*86400,7*86400);}     // starts on Monday
