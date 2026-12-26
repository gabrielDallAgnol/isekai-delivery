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
  'cranearm:teaship>ink',
  'quietinn:steaminn>sandals',
  'seaview:netloft>riverfarm',
  'seaview:saltstore>riverfarm',
  'clearline:lacquer>sake',
  'clearline:ink>sake',
  'asannounced:ropewalk>fanisland',
  'asannounced:sake>fanisland',
  'smallquake:clothhall>gonbei',
  'smallquake:ricestore>gonbei',
  'springcleaning:southinn>eelgrill',
  'springcleaning:icehouse>eelgrill',
  'onebigwave:boatbuilder>riverfarm',
  'angrymountain:steamfield>sandals',
  'angrymountain:bonesetter>sandals',
  'invisiblearmy:barracks>steamfield',
  'invisiblearmy:falconer>steamfield',
];
export const DAYS =
  '4j0w0k3p2r14243k0h2y28053u3a193d1z3n4f1b4b3s35111w02321u4c40214k1d0r2v431o3y38092f2o0o1i4o3f2c1k490a2m250q481a0y0i1p2s4m0l4g0v2z3j2w130f3q2g443x1f3c23' +
  '4i08332j3w17062p421v3h471t0p391q340s451g0z4l0c2a2t162h4e3m2n290x4d3o0u2x094n1m1c4h0e1y18303r04483712224j1h0g2q0y363i0j1s2u3v1x1j4a003b261e3p461r0b3l1a' +
  '3f0d4o1o2r152b4m0q313z4f2g2l192w1347072i0n4c1u41384b0w2e0h341q4g2p0r3t2v1d1z0a4k214332103j2m4n1l3w0p011g2s491v172c0m3a482f0l450v2y27370e3m1114253y2o4e' +
  '20053e1b4044363q230s2h3g4l0c1h4a311e3i1m030w4o3c1w0k3s4d2d2l2u083v182k4i2t1p0g424h2a0d2z1a163x04264m4b2x1i1o0q283l4713382f0z354f0t0o331s1f3o3h4c0x2n0b' +
  '221c463k0r150f4n1y304j062r2g190j4g3b1x1j3u2w251g0h0y4l3t1u2p293p39091d013n1r2l4a212v4d3i121n4k313y0u430v2s2b0s3g36490p1b3r244e0l2z37451e1z0a2h2x3o4o10' +
  '021h3m4m2i140i2o481v4h33111p3j440x0d1t2t273v183a042u0840231a0z263x4c3d2e4l3t1f304i1g340h1w164b321m0q0m122a3k2r460f2q3p2g222v4f3l0t03171u47413h072n2f1c' +
  '3z4d0v3b0b200633104a4g1i2c390p4j1r361k0k2h4e2s0o133u2w4n1o18291b2p3n0r2d3s1e3c0a15043i4b1s450e3q1y3e4k0w3g2z2a21431g0j352u0i3w19492x4c3x0s1v2f370n1f4m' +
  '274f3m2l1l14081q2q3p00123j48304h32250c1c202t0d400x44053y3b1u3u3d1m0z4d2m2b184e0l4i1h0g3o1w2v4o3i2g0q1547242o0r4a1r110m2r224607421j03383x4c1t283n17334l' +
  '1n0j4f34102e3a1d3v0p4j2p0i3t1z3f0e4n3e1a2h0w2w4106370n482612451g2c0b2n0y1x2s4b0s1q363j4g19293p2y1l08004o23311c4i1f2f0h3c2u044e3w112x1i493y1u3r2a0f2t4k' +
  '16393l0q2j4309421w302m4d0v0c1p013q25174m212o0o47103h351y1h4a441d1m0d3d0k3213462b144f2g0p4128072n3s1b4h0w1x0r382v243i4l192w1s053v1k4b2d0g2y3p224j1f0e3a' +
  '3f1i2q0a1q0n3n481o1a3r4n1z2s0v154c3k2h3e0z34260q4m2f0l4531114i0h401v30034e1e1u3b274a3o2l183h4o2t1h2i0x2x091y3t211b4g350s3x4d100b390k462c3j122u1d414f1p' +
  '294k1l3p2n2o02473m1x14492r2g0p431i2z23064j071m323w0j4h2b3c19201e3s370t440v1s0a343z250f2q1c153k4n0r2h3g131r4c300m4l3q331w2v054b1k1o2e3b183n090l0z1t2s48' +
  '4g0w0g2638012p1z3y1a22160d4o2l45313i0c2k274a1g04424i3v36110q2f173m4m2u0o471u10392w0h3x241b002y4d1j1q3f4e2a2r0s4h1i3a0b2g4j1d2n1v0j1n0x323o0p284n3t0f2o' +
  '15483u3d1y461r19353j2v0i1a26402h2x4f3l0r3h1f2t49230m1s3q4c384k0v2d3y0u432b130l2p4408181m300y360e4l1w3w451g0h2l290a3c1e3s141u064b3e0n334o411b21030x4d2r' +
  '2w3i4e1p0q2f394g123o3f2c092y192u24473u0t2m4m1x1h050z4n0s312g154c2t1z3t220k3z1d3a4i1r0b343j283n4a113d0248261a2q460w301o0p370m4l1v3q17071t2x4f0y0g3c3v2h' +
  '3g4o230d1k4h1i1y0c2r164b3x2a2l453s042z1b00421e1w380x3l2w1u0r2v0949182i1n4k0e36120j2p2d3i10433u2c3b0b44253t2s1g4j1f320h1p204n3y390u271c3n470s2u060v401x' +
  '2f4a0n3511143v0q1m2o0y3a3o4e2g2x0f4d192j1q2n4g3j0c22303x034m0l461e26312e4o412t1i4i0w370i1o2h0o3m2q1j28364f130p4h073q2l1v2v3s041y4b21002z1d3w3f4c172s1t' +
  '16480h423d2f2o450e100x2b0m3i321n391h4l0a4j1r340r1b2u053u4e112w4d3o182i14081u4930270j1e3b3y0z2n2a0d4a431g3l0q1z3g0g23331a023j244m3e3r0v2r4k1x1547350s1p' +
  '174f2x1o0c44073q2p2g290p411h4b3w0o2b3a1l213x1d2y4g2m250k3s12013n3748102v0f4n1y1b460w1q2t063h1i4l2h3d164e360h1w2o4h3o1s193u1e260q3b2d314c400a4i2c0j2z3i' +
  '453l1j091m0y4o0d22382u471z3t1a2w1u054a110n2s1g4m3y2f0v0i3g2n154d331v0u172b4g2p0p213w0z3c08280r3k4n302x3n1c490c202t4f0k124j1r2l1l04430x0e341t3f480g2q2g' +
  '4k1h02243p3r314o1x0s224b1f2v42442s100a2i0m134e2a39163m3a1u0q4i3x2h0i192e2y073j1a0l460w351o27334l061k4h1e2r0d3t3g26374c0b2m121v473o0z0h2p401q2f144n0r3v' +
  '2w2c4a180t212u1i4m3l0k321m3y45291c4d0f3b0x054g2n3p0n1d421r38013s4o2k2t16304f081y2x4825190s3f34100p2g4j1h0l3a232e490c311b4b0o3q1s3e00411w1f2r2v4c09131p' +
  '430w2o3i1z0y361o0q4k3z2a1g374l2h2w041j3t3u4h3b260b440j3o2l1x4i330i1c1u2f030v2z4d1746351m0p3h1d2p1q0u28084e39104a1i0m1y3j2u3n47110c2x2b4m3x1b4g2n0h2g3p' +
  '224j0e1l2y14343v0k1w29194c3s3c2d323i1f0r3g4n131p2s2006480x2q1c450g1t3d4i1g3m2z2h4h0d402338014f3q251816312c4l0a0y2t4b2f0s2m491v091k2v47051u124j2p0h3y1a' +
  '1n0l4d3j3b001z193n4e4k2w261e0q430w2a423e27390f4o3t214a1h0n2r3h35111r0b441c3i2l1w3z06321s173w241l0p2y2o2e0r3l4814073c4f2g4b3s0o1f1o010v34411q0k462c2s13' +
  '2u4n0a2k3k2x043v4m262937470i104i3m3a1u0e154e303t1y4g1i363o0s4a0w021m3d0j332b453y223u0n1e2n0z4l3i081x2v0d4c2h192f383g120h4h2p1j0q1z031g2r4o1o460v3q2y1p' +
  '28054f1b2l1648073c234j32243j0l4k3x0o182j2u1f3s492g4b1i1v3l2t2w133v1q0p394d3o100b3f0f1s4n30442c092q1k3z04262n1a2115310i4m021h353i1x293w1e0r2s430x3m3a1r' +
  '2h4e2x190t0y2z1u0e4c2o2d47400a37452a3q114i1g0k363t2v3v4l0h1w3g1m0q4a1l202t4o0s1b14081p2l3y2f2w1d3j4f4g25100b3822173s0m3b28060w4m3e4633122c0p1n1a4d2p41' +
  '150f351s3o2u3l0j481y2x1h4n260r4b0o2s3t2k2m4l0a3x1f3h0g1v314k21032o0v424h05301t18271c0d3q491r36451j0s4j3u091z2r441i3a2a0c0n1d2n4e2g0y2q230l3n2e11373k4c' +
  '430x24403d01324o3y1p2v3s170h1o14340q3w474i1g071u2l4a1e2z1w0m2f393m4g1l0z3c3p2c0e294n132p3i2h0v0r4d2w2u260p4m1a463x351m193f2s4b1v0u22381504480j1i4h3t1y' +
  '4j1d3a0d1q0y2y2a4f3j2x3v0g1t1c032i424c333h4o1x2r0x162o471o0b2m3q18064k373s0o1f1z2v4e08123y270k1k36494i1h252z0h4a312b0240211b442t0s0z4l0c2g3l174d2d3i2n' +
  '3g1y3e0w05431d3b1v094j2p3o1m0l3w45342611140g2y23482w1u4n0f1c2f2u4f3j0t4b32420m183h0v4c381w003c3q1f2h4i1g3u250r4g1r122s0p3r071z1j30284o100a2o1n313m4m1a' +
  '463x0i2l19150e353i2g224e1e412x4h043o133d0x473g1x0s3w0n2r1h1t2v2a3s4l0q271c4d092n0j453b263y4k0d361k2d0y490h21391q2z020w3j2h1i4g2t40441705331v2w4n3v0p1b' +
  '142p4a0c2k2m1u07123p2f374f0o10203n0v4m303f2b3a480l43320r1p18011l4o42232o4h1m0q3k2u4c3q132g282s1d3x0b4b1h0n341s2e3c06473w460f2l192i3r0w0i381y220j0z2z3m' +
  '2v4e1q400p4g242t1a0c162h084l3j4i1e1u333y2f4a00351j2x4d0h111x3u0v1o4504270l4n2q1g4h0e261c2n153k4m0q39203l4k3e0s0y3a2a093t4j1f1p2r0b034f341m18293048053o' +
  '2o0m241h413h311b1w0t44370f12232w492c3x0p160k4c2s1t0z364e1z0c433m190r2g2u1r3p4b1l461d1o323w3f0e4o3c210x2b02472l144l0q393s2d4d2t1c0a4i081u103d2v1i1y4a06' +
  '4g2p0g112628353y170d2h2x4f1f400o334n1x3j2f3u0w450u012c483b3t4j1g3o23380j4h3l2r1m0y2y0h3x1q4b3g361s0p154c09413e4k0v0s2w1w3r0e2b2q1a224e1d3a0m1n0k1i4m3n' +
  '2m25473i1027303v051k2u4o1z0q3q3f31071u4a031b1r4934213z0i2o13442g2s0r18431e420l3d164f3l2z260x482e2n0b461g043w1v0y1o08324b291c4d3j3c2x0h113p2i2h3x4g2q19' +
  '152r1q4n0s0n1f3t1y394i3m0d2f300w4536411w3h4c1j0k3b274e3i100a2w4l3q052g02472a2l182v3u0p134o224j1i2y3n4a330o1e2j460v0r243y140g1z3k384k2x3o1t0c4h062t1p42' +
  '2u4d0f1v1a3f2b4m1k2p4b1h2d072z0148341m193745110q2629313q490a160j4f1u3a2m3s0x1x0u2h3v0n2r1d2f30440941431i0h3l2o3h361r4l1b17044g323i00122c3e3x4i3o0s2339' +
  '284n3c0p0w1n0k4e1f2n154c0e421w2v470i1p3t0z2t3m0b2i3u312a4h13224j063q2q3f1h254a0r2w1s3y071a160d3b4d3j2u0g4m1l1r203n3748190j2e4o102s462b0a3w2p2m260x4f40' +
  '211c4g2z3o271g353i0t011e3c3s2g4k331u0m120z1z0q384c3h4n2r172f143l2o0h49451k30091x4i0f1o3p1b2v1h044l23440v343t2h2x3k1q110b430k242l18163x2c390u3g4o1v320s' +
  '4b3v0n2s1y1n47083b1a2246062p4100132g353i290p2y4e1j4h1d1t0d384j250c2n3q202t3n4m190l2d3s4d104a0w0m3a2b031b3d1m482w4n3y1g0r2u1e1u3u0f154f3j2l1x374g0i2612' +
  '2h31040z3t3h340x0a2j283l2o4l0q172r07453x2f3w0o4o3c4b2x1f1w0s2v1r404c1c4k0e2a1l3p21021h35491n30473i114624100p393r0k4e2t1z140h2n3y2g430v3b052i443341081p' +
  '4i1i360r22004m183n2p2w25120d4a270j4f1d2y4h3s1j0g1s2u4n1y1a3k0z2s3v0c1q2m1m4d3o0x3g2q192b0903384826114b2x1h1v42164e3l0h2j0l1e1u3a3t4j350b3j1p45321o0q1b' +
  '0y4l233x2o2e2l04473w3f4o180u302h0w0n2r4c2v1f4a1x0s4i1g3q1t391c4g3i3c0p213r344f0k281k33083y2f4k2w1306202t0f493n3u1r0a0z4d140g4m3o2p3h1d1u370q2m4n40192i' +
  '440x320r1w43052g3b3t4j2s3k1y1b0m2z231h3m0j2x482c3p4h2409103e4b3g360h1t293w0w4c2q2u173s1m0p15334o412h3z1e2l0e1p012a4e1l2y46251i0s380o473j3c1a2w1u07124a' +
  '3f4d0v1o0b0l2d314n184i3v0i3d1z003y1d4f2g0y4l2c300d1q2t06453t4b0n35112627371g400a2o4g3q0q2j21163l2n0h2v1f3x4k1v2f1c3g493220050x482z2h0f4m192x293u4e340t' +
  '4h2a3o130b22442r0910431i0r381w4j1r3a0i1a2u3m1m0p470o3s1j2g4l014f351s3y3f2c4a2p112e424c310a21371e4g0s';
