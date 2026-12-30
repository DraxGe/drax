<?php
declare(strict_types=1);
require __DIR__.'/lib.php';
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
function out(array $a,int $code=200): never {http_response_code($code);echo json_encode($a);exit;}
function table(PDO $p): array {
  $w=week();$s=array_fill(0,REGIONS,0);$n=$s;$a=$s;
  $q=$p->prepare('SELECT r,s FROM wk WHERE w=?');$q->execute([$w]);foreach($q as $r)if($r[0]<REGIONS)$s[$r[0]]=$r[1];
  foreach($p->query('SELECT r,n FROM rg') as $r)if($r[0]<REGIONS)$n[$r[0]]=$r[1];
  foreach($p->query('SELECT r,SUM(s) FROM wk GROUP BY r') as $r)if($r[0]<REGIONS)$a[$r[0]]=(int)$r[1];
  $q=$p->prepare('SELECT r,s FROM wk WHERE w=? AND s>0 ORDER BY s DESC LIMIT 1');$q->execute([$w-1]);
  return ['ok'=>1,'s'=>$s,'n'=>$n,'a'=>$a,'last'=>$q->fetch()?:null,'end'=>($w+1)*7*86400-3*86400-4*3600-time()];
}
try{
  $p=db();
  if($_SERVER['REQUEST_METHOD']==='GET'){header('Cache-Control: public, max-age=15');out(table($p));}
  if($_SERVER['REQUEST_METHOD']!=='POST')out(['ok'=>0],405);
  if(!in_array($_SERVER['HTTP_SEC_FETCH_SITE']??'same-origin',['same-origin','none'],true))out(['ok'=>0],403);
  $raw=(string)file_get_contents('php://input',false,null,0,600);
  $j=json_decode($raw,true);
  if(!is_array($j))out(['ok'=>0],400);
  // against floods: a scrambled mark of the address is kept for this hour only
  $t=intdiv(time(),3600);$h=substr(hash_hmac('sha256',($_SERVER['REMOTE_ADDR']??'').$t,secret('salt')),0,20);
  $pts=is_int($j['p']??null)?max(0,min(MAXP,$j['p'])):0;
  $p->exec('BEGIN IMMEDIATE');
  $p->prepare('DELETE FROM lim WHERE t<?')->execute([$t]);
  $p->prepare('INSERT INTO lim VALUES(?,?,1,?) ON CONFLICT(h,t) DO UPDATE SET n=n+1,p=p+excluded.p')->execute([$h,$t,$pts]);
  $q=$p->prepare('SELECT n,p FROM lim WHERE h=? AND t=?');$q->execute([$h,$t]);[$n,$sum]=$q->fetch();
  if($n>2000||$sum>40000){$p->exec('COMMIT');out(['ok'=>0,'e'=>'limit'],429);}
  $add=$p->prepare('INSERT INTO cnt VALUES(?,?,1) ON CONFLICT(d,k) DO UPDATE SET n=n+1');
  $ev=is_array($j['e']??null)?array_slice($j['e'],0,8):[];
  foreach($ev as $k)if(is_string($k)&&in_array($k,EVENTS,true))$add->execute([day(),$k]);
  $r=$j['r']??null;
  if(is_int($r)&&$r>=0&&$r<REGIONS){
    if($pts>0)$p->prepare('INSERT INTO wk VALUES(?,?,?) ON CONFLICT(w,r) DO UPDATE SET s=s+excluded.s')->execute([week(),$r,$pts]);
    if(($j['j']??0)===1)$p->prepare('INSERT INTO rg VALUES(?,1) ON CONFLICT(r) DO UPDATE SET n=n+1')->execute([$r]);
  }
  $p->exec('COMMIT');
  out(is_int($r)?table($p):['ok'=>1]);
}catch(Throwable $e){error_log('didgori: '.$e->getMessage());out(['ok'=>0],500);}
