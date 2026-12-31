<?php
// A challenge link: the same game, but the preview in Facebook or Messenger shows the friend's score.
declare(strict_types=1);
$h=(string)file_get_contents(dirname(__DIR__).'/index.html');
$N=['ertsu'=>['ერწუხი','the Battle of Ertsukhi'],'deme'=>['დემეტრე','Demetre'],'raid'=>['ღამის რაზმი','the night raid'],'read'=>['წიგნი','the old letters'],'flee'=>['მთაში!','To the mountains'],'drum'=>['დოლი','the drum'],'siege'=>['თბილისი','Tbilisi'],'build'=>['გელათი','Gelati'],'duel'=>['ორთაბრძოლა','the duel'],'endless'=>['უსასრულო ბრძოლა','the endless battle'],'enduro'=>['ენდურო','enduro'],'story'=>['დიდგორის ბრძოლა','the Battle of Didgori'],'line'=>['დროის ხაზი','the time line']];
$en=($_GET['lang']??'')==='en';
if(preg_match('/^([a-z]+)\.(\d{1,7})\.([0-2])$/',(string)($_GET['s']??''),$m)&&isset($N[$m[1]])){
  $n=number_format((int)$m[2],0,'',' ');
  $t=$m[1]==='enduro'?($en?"I rode from 1121 to {$m[2]}. How far can you get?":"1121 წლიდან {$m[2]}-მდე მივედი. შენ სადამდე მიხვალ?")
    :($en?"$n points in {$N[$m[1]][1]}. Can you beat me?":"{$N[$m[1]][0]}: $n ქულა. აჯობებ?");
  $d=$en?'A free game about the Battle of Didgori, 1121. It opens in the browser.':'უფასო თამაში დიდგორის ბრძოლაზე. პირდაპირ ბრაუზერში იხსნება.';
  $u='https://didgori.ramstart.com/c/?s='.$m[0].($en?'&amp;lang=en':'');
  $h=preg_replace('#(<meta property="og:title" content=")[^"]*#','${1}'.$t,$h);
  $h=preg_replace('#(<meta property="og:description" content=")[^"]*#','${1}'.$d,$h);
  $h=preg_replace('#(<meta property="og:url" content=")[^"]*#','${1}'.$u,$h);
  $h=preg_replace('#(<meta property="og:image" content=")[^"]*#','${1}https://didgori.ramstart.com/og-c.jpg',$h);
}
$h=preg_replace('#<head>#','<head><base href="/"><meta name="robots" content="noindex">',$h,1);
header('Content-Type: text/html; charset=utf-8');header('Cache-Control: no-cache');
echo $h;
