/**
 * WHICH FIVE THERE ARE ON WHICH DAY, for 730 days, after which they come round again: dealt by scripts/deal_board.mjs,
 * which says what is asked of them, and by nobody's hand. DAYS has two letters for each delivery, its place in WAYS
 * counted in the ten digits and the alphabet; the first ten letters are the day FIRST (board.ts, dayNow).
 */
export const FIRST = 20800;
export const WAYS: string[] = [
  'plates:potter>steaminn',
  'plates:potter>lacquer',
  'plates:kitchen>fanisland',
  'plates:potter>saltmaker',
  'masks:lacquer>kitchen',
  'masks:lacquer>southinn',
  'masks:lacquer>fanisland',
  'lutes:silk>oldlord',
  'lutes:silk>bathhouse',
  'lutes:fanisland>saddlers',
  'tofu:dikefarm>shrinetea',
  'tofu:dikefarm>sandals',
  'tofu:terracefarm>southinn',
  'quietbell:anchors>bellkeeper',
  'quietbell:anchors>mossgate',
  'quietbell:anchors>oldlord',
  'doll:saddlers>steaminn',
  'doll:oldlord>silk',
  'doll:saddlers>riverfarm',
  'lampoil:saltstore>headland',
  'lampoil:riverfarm>headland',
  'lampoil:saltstore>lanterns',
  'sugarcastle:kitchen>falconer',
  'sugarcastle:kitchen>mossgate',
  'sugarcastle:kitchen>quaystore',
  'charm:shrinetea>templetea',
  'charm:terracefarm>templetea',
  'sevenstones:moor>mossgate',
  'sevenstones:moor>oldlord',
  'lastsnow:snowcut>steaminn',
  'lastsnow:snowcut>sandals',
  'goldfish:fishhall>bellkeeper',
  'goldfish:fishhall>bathhouse',
  'goldfish:riverfarm>silk',
  'broth:southinn>barracks',
  'broth:eelgrill>archers',
  'broth:steaminn>terracefarm',
  'springwater:steamfield>bathhouse',
  'springwater:steamfield>barracks',
  'springwater:bonesetter>southinn',
  'indigo:dyer>clothhall',
  'indigo:dyer>silk',
  'indigo:dyer>netloft',
  'lily:riverfarm>mossgate',
  'lily:terracefarm>oldlord',
  'lily:dikefarm>kitchen',
  'rightsea:headland>saltmaker',
  'rightsea:headland>boatbuilder',
  'rightsea:netloft>kitchen',
  'goodsentence:ink>oldlord',
  'goodsentence:ink>saddlers',
  'goodsentence:ink>gonbei',
  'newsake:sake>fanisland',
  'newsake:sake>gonbei',
  'newsake:sake>barracks',
  'inflower:mossgate>dyer',
  'inflower:mossgate>netloft',
  'inflower:mason>southinn',
  'buns:steaminn>lakehut',
  'buns:southinn>netloft',
  'buns:steaminn>archers',
  'bream:netloft>kitchen',
  'bream:netloft>saddlers',
  'bream:fishhall>terracefarm',
  'medicine:bonesetter>lakehut',
  'medicine:bonesetter>dikefarm',
  'medicine:incense>gonbei',
  'newtea:terracefarm>quaystore',
  'newtea:shrinetea>teaship',
  'newtea:terracefarm>teaship',
  'onesandal:sandals>shrinetea',
  'onesandal:sandals>lakehut',
  'onesandal:weaver>mossgate',
  'embers:hayfarm>maples',
  'embers:hayfarm>boatbuilder',
  'embers:dikefarm>riverfarm',
  'sorry:barracks>anchors',
  'sorry:archers>lanterns',
  'sorry:oldlord>southinn',
  'shavedice:icehouse>boatbuilder',
  'shavedice:icehouse>incense',
  'shavedice:icehouse>hayfarm',
  'theseal:silk>quaystore',
  'theseal:lacquer>barracks',
  'theseal:silk>boatbuilder',
  'moondumplings:ricestore>fanisland',
  'moondumplings:ricestore>bellkeeper',
  'moondumplings:hayfarm>headland',
  'newkite:saltmaker>netloft',
  'newkite:boatbuilder>saltstore',
  'fromthesea:headland>lakehut',
  'fromthesea:lakehut>headland',
  'fromthesea:lakehut>saltmaker',
  'towels:steaminn>archers',
  'towels:bathhouse>falconer',
  'towels:steaminn>falconer',
  'peppers:saltstore>eelgrill',
  'peppers:teaship>kitchen',
  'peppers:sandals>terracefarm',
  'sleepydrum:drums>barrels',
  'sleepydrum:drums>anchors',
  'sleepydrum:drums>teaship',
  'stiffdragon:lanterns>clothhall',
  'stiffdragon:lanterns>needles',
  'noodles:eelgrill>falconer',
  'noodles:eelgrill>barrels',
  'rattles:sandals>terracefarm',
  'rattles:steamfield>terracefarm',
  'rattles:rakes>riverfarm',
  'newrope:ropewalk>mossgate',
  'newrope:ropewalk>saddlers',
  'newrope:ropewalk>oldlord',
  'clappers:barracks>falconer',
  'clappers:falconer>barracks',
  'clappers:falconer>ink',
  'seaweed:netloft>saltmaker',
  'seaweed:rakes>netloft',
  'seaweed:saltmaker>saltstore',
  'soap:steamfield>archers',
  'soap:steamfield>barracks',
  'soap:sandals>terracefarm',
  'lastautumn:maples>templetea',
  'lastautumn:maples>netloft',
  'twosisters:southinn>combs>needles',
  'twosisters:eelgrill>clothhall>archers',
  'twosisters:southinn>lanterns>ricestore',
  'nextmove:oldlord>incense>quaystore',
  'nextmove:mossgate>lacquer>bows',
  'nextmove:fanisland>teaship>ink',
  'screen:lacquer>kitchen>bathhouse',
  'screen:lacquer>oldlord>barracks',
  'screen:silk>gonbei>dyer',
  'oneflame:mossgate>mason>bellkeeper',
  'oneflame:shrinetea>templetea>cliffshrine',
  'oneflame:mason>saddlers>barracks',
  'goodkettle:potter>southinn>umbrellas',
  'goodkettle:anchors>southinn>eelgrill',
  'goodkettle:terracefarm>steaminn>bonesetter',
  'twobaskets:riverfarm>netloft>saltmaker',
  'twobaskets:fishhall>gonbei>weaver',
  'twobaskets:netloft>saltmaker>boatbuilder',
  'rumour:fishhall>teaship>fanisland',
  'rumour:terracefarm>dikefarm>shrinetea',
  'rumour:bathhouse>gonbei>clothhall',
  'leftfeet:sandals>steaminn>bonesetter',
  'leftfeet:sandals>terracefarm>dikefarm',
  'leftfeet:sandals>barracks>archers',
  'widerstreet:weaver>gonbei',
  'bluepoles:dyer>potter',
  'paradeday:needles>gonbei',
  'paradeday:eelgrill>gonbei',
  'cranearm:ropewalk>ink',
  'quietinn:steaminn>sandals',
  'seaview:netloft>riverfarm',
  'seaview:saltstore>riverfarm',
  'clearline:lacquer>sake',
  'clearline:ink>sake',
  'asannounced:ropewalk>fanisland',
  'asannounced:sake>fanisland',
  'smallquake:clothhall>gonbei',
  'smallquake:ricestore>gonbei',
  'springcleaning:icehouse>eelgrill',
  'onebigwave:boatbuilder>riverfarm',
  'angrymountain:steamfield>sandals',
  'angrymountain:bonesetter>sandals',
  'invisiblearmy:barracks>steamfield',
  'invisiblearmy:falconer>steamfield',
];
export const DAYS =
  '4h0w0k3p2r3h1g043b2g2f2w3i1e0t3w314b121w303s1u184k441q2l3l0p0y364d0h1z012p253y49462c391j0s211c4l410d1408472t1o294i1i2y0a0o331s1f3j2v0x3q481x0j3e4g1126' +
  '034e341y3t432a0f1938221a4c093a164a1r0b3m0n2s1h4m1m443x2h0i2q45053p2n1k3g4j1v321d273u0v350r2x471u0q402u3l4i0e122e10073k37172b4f3s3d0m253y481b2115063o2o' +
  '431i2z0g1p4h0w0l1z2t3f4d2g2l0p011e3c3v2i2d4l13393i0z411w0d49280s3n311a2v1g244k0c2w0h471o1922303r4b0u460v1t0q342f4i14082p00421f4e2s2m051r3p4a4g2a3k1c3a' +
  '44323m0b2k210k3x2x102u4m0r1h2h373s0o4818202r4c09114h040x2640430e363w1v292o1l4j0a153j0i1p2n3g3b1u471b2v3o1m19490j4d2b0z2y4i3n2e2s0p0233134l2i443v1e2338' +
  '0n1i4k3i1x0v0g3a452g174b2w0s3y160l1z3q2p3f4e2c3d101q354f0f112f303r0648431d1t0q39280831421c032h3x4m181n3l1j2l0b2u243k0h4a224h0w2r0r3u0m2q1w4c2x2a4d3o12' +
  '141u043c4i2007471a3e4g341m0c1g27370d3j1e2m260x4j3t443v1p2t0p3h4b0j2z230232483n1k2w1s3y051b4f2p3q0s2g0z364e401v3r172c3b0a4h1f1o3i09150e1y3d490l2d1h4l2n' +
  '280i473w2y2146062r134i33250o103z354k0v1q3f4c2o0q2j432a3842192f4a001d3o2v3v0c1c1z2h2x1i4m0h16300d481x45321l3m0r290k2t4j3t3g260w374b0n1u36123y1n4d072l1a' +
  '4g043q3c232u1g3w1w0t172b2z460f140g1y472r4h1r0s3j380y250p404i2w113x4c2g43331o1j3p011e2q3s492d1h4l2n0a440j2s1s18220x4f3b092v3l0q48263u0z354e0r45321x1b0u' +
  '3h1d1m0e2o2f301g0m4k15473i1q0c27394m42192x050v1u3t200h4a123e3z364d101w4h3m3a230l432c1a0p2y3f1e2l0f1p441i2q082h46333j0a2k4i022t24402u4b0w1v0s0y0g1y493o' +
  '4g3x2a2z1b1q130n4734293d4j3n0k2m044e3w182o1f2e480e2116093i3b0x45311o0b031c4l1s2s2v2c4a1l410m114c2g3p171r2l4f0h2f384h1g0514073c3v4i0j4d0z351m3h1d1u0q4k' +
  '2230003l1k2w2647123y432p0i3o1z284m0c371i2u0r3k2h19440f3a2b3t3u0v2t460u3f331t4b1b0l2x1f481x2m131p063q4g250p1039163x084j234h1h343j2j4i0o2r1y182v3s4l1o1a' +
  '270w3n2q0a3g2n4c0d2g43310h111v2w241l4940441d1u3y090y4k2s0k21153v0q1m3701473i3b192o4f0e1z3t0x4e2e0s3e0n1r48361b2u1i054a1w284m10323o4i2x1f260b163x4b1s39' +
  '2m2a3s180t2f300v0r454h2p0g412h1n1h3m3a0p00234d2r1a4335130l1x443u3d1y060y2n1u4707143j2y0a1p2o1d3q4g0d0m482c380w3h24172t0q032i4j361g461c0h1o3y294i310512' +
  '0j0z3c3n4e22303r4l0s4h1e2p0b2g2d3v081j2l3f0f34191q014c401v39490n263p11152b4k2s0l27324m103i443s061t3e2f0x473z2z2v1i480p3w4317073a1r2w1z0a3l1b1n4a1f2t0r' +
  '0o333q4b2j14360d412h450i3j131w21370v4j3g4i1h022a2n2u4l1y0c1a2x3n4d1k1m0y250k3p2y4f3x1e0s2g443104113t4h0x1u34092e2r47400q433u3b0h1922002q1j3k2v1i4m260j' +
  '150e481v382h2w134e3m29493o100b4g3s2b2t0p2f3w2m4c0u462p0i1t182u4l1z3j0w1q0m1f333y214i2x1g42440f2z1w3l281l4a350r1c4f083a3t3h24172r0a162o061u4k0o472c3q2l' +
  '4h1h370q1y0y0g3i4d2i22300v41031p451d3b093g481x311a15043v492s270l344j18432p1k1o0p2d3s4b12393z254i0h2y021e2n3o2g461r42071b3u324m1s0n0z2b4e0s3d203n0w4a3c' +
  '2f0d132v4c4g06381m192h472w3q0c283j2l1g0k441q1l0841214h3x350r431c0i3a3t144b0e262o0m481v1f30030v1t3m2r2u2a1h4i0t0y4k0q1p334511393k0a3h0h49223c2x4d041o1a' +
  '0l4f1d2z1w293e0x09422e2s473l1816341u4j0p4h2c2p3o0c431i2n3i234431053w1z3g121x0f302v4e1j2g0g2f0z4l0s2t4i1f0o1m3y14354k3s0j011r2l3p1c203n4a3b0b3f4c0w382k' +
  '2w0h2448192h32134g0q282s1g3u4m152b3t0r2o1n1b0d364j213x0710462u471k0k1y002z260v3l371e1t0p4f274d043o3c443v0g111w174b0f412x1c452a093d4h1i2q233j3h0w1q0s2r' +
  '0m1u31483y0z3b054e2g4i1d2y3p2e432519390t14351z0c492v1h2c0j3i020v4l2n1x3r47082s1b2o4g1r12062f44331l402h0e4c3g2z164d34260b224a2u103j0o1g4m1s3829180i2t48' +
  '2m0r1f3s2i034i2p3m1o0l2w4k1v0w2d4b3q3a1c46312a130q144l1y3w0f4h3x1u360c212v1j4942431e0h3t393f0k242r190z2y07471q274e3l0p2n2f0x0d4j2x0n4c3v1m3e44051a3i3c' +
  '4i3211021w37451i41262230153o4m4f3m100b2g4a2w1l2c093z1d2q0e1p3h062t1o1b4h170s341v011h2548382m13473q0q2u4b0v0u2h0y3a0g234d160j2p3j1z281f3s2z0a3u334k0o2b' +
  '431g083y1m4i2e361k42461r0p3l2s3f4l2l221a203k0h493c2o4g04123p440k321t184h1h3w1w0t2f0x472v412x4e3m0r2g29301e480c1c453x2r240z4j2307390n4c1u133d150d351x3u' +
  '001y19313i1n4i0w3b0q0j2p2d1d402w051q1i3y432a3o0u1a2m264a100a27370e3n4k0m121v472t2u4b17091s032h3v4m2y3g1m1e4d3e441r340s3j2f1g4f0i2l3r0v2q2b0l200f11493p' +
  '0y481u32063w0n2s182j144l1o0b302x4e1d0r1p4335410p1b214h3x0x3a4g1i0g3i382v3s0k1j1x013q2n192g3h08331y4i46042t1q1028360d4j1a164a2c3y0s4f1e422p2i1n394m0h3t' +
  '2u2447170a2h2w480q1h440v3b3l2345072l1v1b3u3d1s0m4c00122a4d3j433s0i1p2y152r3x250r4h321z180j4i1f2d3a0p292o3m0b1k0x4g2n093p3f0f4k2b1c223046113k0y1t0h4b37' +
  '172s0o481x140647263e2f033v4l3c0l2x1g3o1m270w344j0c2149311d3g44082p1u3t0z4e3j2k382v0d1y184i4h3n2g2r132m411w1i04430k0v3a2c16333q0q4c4f253s1b0t294a1e2z0b' +
  '0y1o074d372h450e363y2u1g051q42204m0s192o003c1l472b4g3w2s0i111531260p482w3l09231a440l1x3i2l0n1h354k2g3h1r060x3d4h1f2p1s0a3r4l100h3016394e250r013v181z4i' +
  '0j2x2a3o122d4b2t1c40430f3b1v1j2o0m1m1e3x2v3m1u490q2h470z2n0b3u0w4f042628361i3t0l2f1733460u154c3q2z1p211b2w480e1n4a2r113y001s1f2p3j0x3g4m1y0c273e4d3l0s' +
  '443v35100p0o1g2c384j45310g231a4h1r422t052u071u4i193f0d2y1w1k0k0w2d3i2l2x3n2g130q02473o341o140h3s492q22433x1e3a0m48182s2i280r1h4l372f324k0z08204b1c2z0a' +
  '2h0f354g40440i3k111v46241l3w2n0o4e1d3c2316394m1m3q2v0v0s2a3y0y4j06311p4i072r2e3t01472o192k3h120h1x302w483j1g2g153v0c4a3b4h3l0p1z1b433x26380r270j3d104c' +
  '1q424533042f440e36134f2b2q3i093u0w0n2s1t3g2y1w4d1f22492m3m1j021h253p3c29373s4l0s2u0g4k1r172x2c1c470a202t4b400q3z1d0d2j4i164e3j341o4h0v1u0k2z03381g3q48' +
  '43052h2p180z4j2332084g241l3t0r2v4m1y0h3w4a1f0o2l1x3f4d351t1a461p3o2y0p142a3k0l3b2w4k3y1h2i37470226124i2e2r100b213r0w4c2o1c4f3341064h1e2n0e1w2u3n1r0u49' +
  '0j2x3q1m1944361u110q2f3u0n2s48451i3a3i2c16321z3t05280s3x0x3d0y2q0a2g4b431d1o3o303h344j091a0147172l1v223v0m4l132v4e1k0g1y142b2t0f4i29394c400c4g313m0p1q' +
  '3f2p25104a2w1t3q071h032h3k483e2e0h0w3b3y21441c3s2n2u4d0k1842150e4m1m384h1f32260b490o1j2z1w2x1i4k1u063h0i473a2f460v0r1p3t274e363i1243082g2q194i0z243o0t' +
  '1n1a4b2r41220l3z1d2l16304l1z0q4f3l390h1t3f0d34481v443w3d11040x4526093c0n2t1o3p1b2m4j0c1g2a4h1e3j332h37021u4m102v3m1l4a0p21140g2y3v28363s124i432p1y180j' +
  '3g2n051q474g1i3y2c0s0m402s0v2i0y3a3n4d1x2w4c0f231c2d32134l0q272o08483i440k1r1935461d3o0u2g002z2b3x0x4h2r3w0b1s2u4e3m101w2f393r0i112x1h244k0p293e4i3k0r' +
  '154b333q1z1n170d4m2l47041u3c1b3h0w492s0a431e0h2h3t2130021k422v3n0j1x13201g3u34484f323i2c192e2q3p4c0e3z3b264a09440v2t1p0t45061a232y144l0s1w384i2w1m3l1h' +
  '0y412a4d0l2f3v0n4b2n3g4j072g3d283j1f2p0c2u3q1y0f1b4h1r113705172s473n1o2x1i4m1s0q03311l2548430x09351v441d400a2o4g3x2b2z1c153s0i394k2m3m4e1p0r462t103p2i' +
  '0126493a192v4c0w1u0p223u0m4l13201f333y0j164i0d341m2947043i2q3f082h1k2n4f1r0b3b1a4h1g250h30370v4j1x0o0y3n4a210s034d1e2r3t172c3e45422o2e113x4b1531480q2g' +
  '0k3g361h26271c0g3c3j430w0723392u063s1j4k4i3v0m2l1v2f440e2t3m2w4019471q4g2a3o120c0z1z0p493314354e2h0t4h1f0h1s382m1o1i3y0l223u462p0r282r0518482d4c3q3a1b' +
  '4f0f1y3t1k013k34114a430v412c370k4d3l2x1m3w451d2z0b214417083x3h4m1u320u2f4i0n2s102v1h063i1z003b1r0x3o162o470s1w4g2413300q2w4j0a2g1j3f4e2b2l184h1f3u0e1t' +
  '223r1g354843310i1p3y0y1o2t4b0j490w0o3n3d2x4l261a0r154d381v402u1u04123p293w1d2y09462a3j2n0p2h47021l3c44340h1h1q4i0z1y0c2p160l4e3m2s2e4m3t321b1n300f4c19' +
  '2v3q4k0q2i4a0v073g1w27371i0g41212o4f06132m3i1e481r45253b0a3s2f3x1j0m2y0y4b0d2r2g004j363v1x3f312b0s1c4i2w1z081g2u04471t18430k3e3o24140h1m3y394h1f0e4230' +
  '442h2p113t283j4c0x0b2x1q4l100p4g333l1b2k2v1i1v490r3g1u072n19201e3c3u4d46053p122t0n0w3840230z4m260d3d294i3n2q0a1n47353i1a43172c0q2l031p4b3s3b1531481x0l' +
  '4h1l3w0i1s0o4e2r2410222w4k1d3o3z1g4a1o0c441c360f1z270x093a3t2o4f2b190u3h4c0h2z2f16394d04424i3v2x260p021i2n3j2g2u1u4j3y1b29471k350s0j452s13232d32481808' +
  '144l3s301w370v0n2a414h1h052l3q200d4k3e1a2h2p4g1e0q2w1m0b3m492f033k2r11431r19340r3f330g1s4i463x2b3c1j270x0f4m3p0l0z401x472238443l092v1f4a3t1y1q120m2t4e' +
  '2o4f3j0c2j2d1i3a0h3w011u0w363y0y250k3248214h061c2z451d3q1o0p0o2c391k41430d2n3m1w2f17082u4j00131p354d';
