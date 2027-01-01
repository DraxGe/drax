<?php
// Numbers for the owner. The first person who opens the page chooses a code; after that the code is needed.
// Forgotten code: delete didgori-data/stats.hash and open the page again.
declare(strict_types=1);
require __DIR__.'/lib.php';
header('Content-Type: text/html; charset=utf-8');header('X-Robots-Tag: noindex');header('Cache-Control: no-store');header('Referrer-Policy: no-referrer');header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'");
$css='<meta name="viewport" content="width=device-width,initial-scale=1"><title>დიდგორი: რიცხვები</title><style>body{font:16px/1.4 system-ui,sans-serif;background:#0d0807;color:#efe1bb;margin:18px}h1{font-size:26px}h2{font-size:19px;margin:28px 0 8px}div{overflow-x:auto}table{border-collapse:collapse}th,td{padding:7px 12px 7px 0;text-align:right;white-space:nowrap;border-bottom:1px solid #4a2f1f}th:first-child{text-align:left}thead th{color:#c39a56;font-weight:600}p{max-width:40em;color:#cbb98f}input,button{font:inherit;font-size:20px;padding:12px 14px;border:0;margin:6px 8px 6px 0}button{background:#b01f13;color:#fff;font-weight:700}</style>';
$file=folder().'/stats.hash';$hash=is_file($file)?trim((string)file_get_contents($file)):'';
$tok=fn(string $h):string=>hash_hmac('sha256','stats'.$h,secret('salt'));
$ask=function(string $t,string $l) use($css):never{echo '<!DOCTYPE html><html lang="ka">'.$css.'<h1>დიდგორი 1121: რიცხვები</h1><p>'.$t.'</p><form method="post"><label>'.$l.'<br><input name="c" type="password" minlength="6" maxlength="60" required autocomplete="current-password"></label><button>შესვლა</button></form></html>';exit;};
$in=$hash!==''&&is_string($_COOKIE['dg']??null)&&hash_equals($tok($hash),$_COOKIE['dg']);
if(!$in){
  $c=$_SERVER['REQUEST_METHOD']==='POST'&&is_string($_POST['c']??null)?$_POST['c']:null;
  if($c===null)$ask($hash===''?'ეს გვერდი მხოლოდ შენთვისაა. აირჩიე კოდი (მინიმუმ 6 ნიშანი) და დაიმახსოვრე.':'ჩაწერე შენი კოდი.',$hash===''?'ახალი კოდი':'კოდი');
  $q=db();$t=intdiv(time(),3600);$q->prepare('INSERT INTO lim VALUES(?,?,1,0) ON CONFLICT(h,t) DO UPDATE SET n=n+1')->execute(['stats',$t]);
  if((int)$q->query("SELECT n FROM lim WHERE h='stats' AND t=$t")->fetchColumn()>20)$ask('ძალიან ბევრი ცდა იყო. სცადე 1 საათში.','კოდი');
  if($hash===''){if(mb_strlen($c)<6)$ask('კოდი ძალიან მოკლეა. მინიმუმ 6 ნიშანი.','ახალი კოდი');$hash=password_hash($c,PASSWORD_DEFAULT);$f=@fopen($file,'x');if(!$f)$ask('ჩაწერე შენი კოდი.','კოდი');fwrite($f,$hash);fclose($f);chmod($file,0600);}
  elseif(!password_verify($c,$hash))$ask('კოდი არასწორია.','კოდი');
  setcookie('dg',$tok($hash),['expires'=>time()+31536000,'path'=>'/stats.php','secure'=>!in_array($_SERVER['SERVER_NAME'],['localhost','127.0.0.1'],true),'httponly'=>true,'samesite'=>'Lax']);
  header('Location: stats.php',true,303);exit;
}
$p=db();
$C=['v'=>'გახსნა','n'=>'ახალი ადამიანი','r'=>'დაბრუნდა','story'=>'ისტორია დაიწყო','fin'=>'ბოლომდე მივიდა','mini'=>'მინი თამაში','dd'=>'დღის გამოცანა','line'=>'უსასრულო ხაზი','who'=>'ტესტი','ph'=>'ფოტო','sh'=>'გაზიარება','ch'=>'გამოწვევით მოვიდა'];
$F=['f_facebook'=>'Facebook','f_tiktok'=>'TikTok','f_instagram'=>'Instagram','f_youtube'=>'YouTube','f_telegram'=>'Telegram','f_school'=>'სკოლა','f_poster'=>'პოსტერი','f_linkedin'=>'LinkedIn','f_x'=>'X','f_pinterest'=>'Pinterest','f_viber'=>'Viber, WhatsApp'];
$K=['თბილისი','ქართლი','კახეთი','იმერეთი','სამეგრელო','გურია','აჭარა','სვანეთი','რაჭა-ლეჩხუმი','აფხაზეთი','მესხეთი','ჯავახეთი','თუშეთი','ფშავ-ხევსურეთი','ხევ-მთიულეთი','ემიგრანტები','ფრანკები'];
$D=[];$S=[];
foreach($p->query('SELECT d,k,n FROM cnt ORDER BY d DESC') as $r){$D[$r[0]][$r[1]]=$r[2];$S[$r[1]]=($S[$r[1]]??0)+$r[2];}
$row=function(string $h,array $a) use($C){$t='<tr><th>'.$h.'</th>';foreach($C as $k=>$_)$t.='<td>'.number_format((int)($a[$k]??0),0,'',' ').'</td>';return $t.'</tr>';};
echo '<!DOCTYPE html><html lang="ka">'.$css;
echo '<h1>დიდგორი 1121: რიცხვები</h1><p>„გახსნა“ ითვლის, რამდენჯერ გაიხსნა თამაში. „ახალი ადამიანი“ არის ტელეფონი, რომელმაც პირველად გახსნა. „დაბრუნდა“ არის ის, ვინც სხვა დღეს ისევ მოვიდა.</p>';
echo '<h2>დღეების მიხედვით</h2><div><table><thead><tr><th>დღე</th>';foreach($C as $n)echo "<th>$n</th>";echo '</tr></thead>'.$row('სულ',$S);
foreach(array_slice($D,0,60,true) as $d=>$a)echo $row($d,$a);
echo '</table></div><h2>საიდან მოდიან</h2><table>';foreach($F as $k=>$n)echo "<tr><th>$n</th><td>".(int)($S[$k]??0).'</td></tr>';
echo '</table><h2>კუთხეები</h2><table><thead><tr><th>კუთხე</th><th>ამ კვირაში</th><th>სულ ქულა</th><th>მებრძოლი</th></tr></thead>';
$w=week();$A=[];foreach($p->query("SELECT r,SUM(CASE WHEN w=$w THEN s ELSE 0 END),SUM(s) FROM wk GROUP BY r") as $r)$A[$r[0]]=$r;$N=[];foreach($p->query('SELECT r,n FROM rg') as $r)$N[$r[0]]=$r[1];
foreach($K as $i=>$n)echo "<tr><th>$n</th><td>".(int)($A[$i][1]??0).'</td><td>'.(int)($A[$i][2]??0).'</td><td>'.(int)($N[$i]??0).'</td></tr>';
echo '</table></html>';
