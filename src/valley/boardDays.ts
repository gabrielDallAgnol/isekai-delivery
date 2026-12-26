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
  'springcleaning:southinn>eelgrill',
  'springcleaning:icehouse>eelgrill',
  'onebigwave:boatbuilder>riverfarm',
  'angrymountain:steamfield>sandals',
  'angrymountain:bonesetter>sandals',
  'invisiblearmy:barracks>steamfield',
  'invisiblearmy:falconer>steamfield',
];
export const DAYS =
  '4i0w0k3p2r3h1g043b2g2f2w3i1e0t3w314b121w303s1u184l441q2l3l0p0y364d0h1z012p253y49462c391j0s211c4m410d1408472t1o2v1h4j1t0c290j32481d0x4e0o341x4f0g1y3e3j' +
  '034a263a1922380e3q10433x2a2o112e2s4c3t1b153v4n0a1p2u3m1m0q1l2h2x1f4k093f330r491v4g0v2n063p2717473i2z2f0l451i404h0f361c2k4j1r0b3b3n3r1e1s4d370z48232p07' +
  '2m132b3o0p443u190h2y3z1g053d1o0m4m412t2g430x32250s004l351x1a163s4b1u3a201d2q0a4a2w123l0d2i280i473w10210n2r4e422v0v260k3y4i1h08383j3h4n2l182h4f2a3q0u30' +
  '2x4c1p110q1406331m4j46340r1c1w2d0w4k3t2s441i072339430g1z3e3k173g4m1t0c2m481f3x0j2u2449130p02472c3o3c0y4b3v2f2o27370f401j210v2z450415313i1q0b4h1h351o0l' +
  '0o2t1s3y1b2w114d3n2g3f2p0i182j0z4l2b0e394g1d2n093p164j3s3b1v030w4c3j1y2v4n261c0q22301g430t441r42052o282s4e0s193u32480c2e4i3x36122h370n4b1u103g240h1b3d' +
  '1n4a1e2y3o461i3a3l0p15472r0r1x2u060v1z3w4h2a0f2l174f113k0b2i294j31073t011f2p4k1q0k4d2x1m3y0m264m1h382v0g411w1a21440d351k0x052d3v3c4i3q2n0a2g203n304l18' +
  '002t3s4c1p144n1s3j330y482c3e092o451d0e1v2u0i4e1b40283o0s340w2f0l4g1g2y2w13470423432h1j2l0q03493m1y193f31081u104j3x2b3a0o461q0r2s3t15254k3i391n4d1f3q3d' +
  '221a2x4b414a023n2n1w0z4m2q0d3w17364f0h1t270j1i482r3g2z0p2g1l4432243j0b431r1107382v47051o1b3u0v0n2a3c3r1e1u4e0s164j343y2k0l2e4l2t3l2w2649100a2h451g0842' +
  '3h4n0q2p1a4i331z3o0x4g2b19370t29300e3i131435481x0j0o4c3v3a230y0g2r4d2f3z1d2q0p1p3f321m1j4a430w3m0b2g002z2c173s2m1y47061c2u121v0f4j4h36094021441h3b3p2i' +
  '2x3k0h491027393l4k0a463x25180r3u0m1z2s4b0l4f1r2l1e223r4m1k2p2d33480q1a1630043q1s430v3c1w08014e3i1o382v4724133y2h3g1g0s3e282t1f0k4l441q3m190e2f4j3v0z2n' +
  '154c3o3b1v2o4g0w0i1m370n1l4n1y2u1u1i3t063f312a110p214a023441450d262l1b4i1e2z0b1p144b3x0h3d2w3q470r2g290j3n2s180y483j321w441h071t3w204d36420q4f2c303s0t' +
  '161r4k04393h0x0f2n22284m2q0a1a4j1d1o0m2r4h0831123y2v1g490g2j46243i3c19144e383p1s0k473m2x1x032h0w4n2l2e2t051c414i3v351j0s1n2p0i113t0z1z0p4c33432a3j3b0c' +
  '3g48230d1e0j1i4g2z26293e4j0v4044341u18092f4a3l2u132w0h4d1q100o2b4l2r1b3u451d3a0q204b3q2o0u15473i371m22173x012y2m25120a3s2d320r3n492x044k1v1a3h071t4e1k' +
  '0m482s1f1r160l3b2c3o430f361o3y030x2p4m3j4h3v2f380s2v1g4j1x0t463142192g27304c110c2w1u3m4l1c3r1e2l0e234f0w063i1y4a0n1l351m0z2q0p1q473z4n260k1i442h092y3p' +
  '452b2t0r1a2u0i3s48183w3d1s021f4i33411w05214j2m123n2x3k1p100b430x3o3a24144b3x2o0q3f340h4k2i0o1h2r2g3t2v4d08171z4g0d3m1v37220j470z40443u0v262z2w1u4c1b0u' +
  '29492p3q13003c2a1g3j4h35190s2h15061r48384j1d2s2e0a3g2n1k091x430f1y303l0y0g4e3w21284l3y0x312u4m1o3s1c012c391h410k3e472d122o4f250c3o163k4b3b0p224a2x0h10' +
  '0m1z2t4d1f44052g2l184i3v340r1w2f4j002y1l37451i1t073h4n1m0q32432p420a1a1426490e3t0l4g0w2b3a273u3d130g203x364k194h1h2r0s3p0o1e48233j3g4m0c331u15044e1q2n' +
  '460v3c0p2i02473m1o394f2a0d2q1b4a2w25113q0n2s1f1v400y4n0h322h2v4c1p3y0u22441709350w453i381y294j3s062z0j1i2e2l3n2x1d4l0q3w430i1j3a1w3f1r482r1c4g2c0f123o' +
  '1n2o3x100b1424470r302f0l461g2n270x3l4k3e001t18364d212u0442492008333t1b0z4b3k2g0p150e264m2y4j1e2t0m2k4i3v2b3c0h2m1m194e0k3g1u0v0c392v1i48071p4431132h3y' +
  '283q4c1a3d162s4n401x4h1d3j2230432a2p100l3u0w2d054l2w1o3n0d1837470n1l1z011r11344a4f3s2r0s1w294j1g420q1c45321s0a0y2q3i082f2x1f3o230t14044d3w3b4i0f25172y' +
  '0o4b3x2g2n3h4m1y0x2s44361u3t1a2u2c094k1k0j33134g1v27381i483l032o1e263p2m100b4e1p2h0v0i463j1647350p2j4j3v2e3c193f4c2t0r212w1m3y49063r2a0e1239430k2p1d40' +
  '2v1j1q4n0c280h1h4l304h3q3a2f1c4f31081x3i0z4823052r374d3n0m1800134a243d0w4536412g3h4b0d1s2o201f3u0q2n2u4m0s1w1b15470i1p3t3z2b1l390b4j2x1g071o0y2y210j3l' +
  '03174c331u2h0v354k0o442l260p1a431e3o1x0u2d042s49122v1h2c3y481n303k4n0r3g0h321y19293w4e3b0c462p1j40230147343p1b4g0f102t1q2f4a2w110516093i242y3r0w0l4b1t' +
  '4j0n3n3e1z3f1i3a0g1v4i3x360s2g43173q2q0a441d1m0d380z4l0q312b223u4f1l2n154d3j252z0k0v1u2x482u0h47131x282s0649424h2p0r3t2h371h3m0p2j021r2l1e3o453b3i1a0b' +
  '3h4c321o0x2w4m1y180e164j3v081t0l2e103s3d0o1g344k2300261f393p291c4e0i3c442o3j110a430v2r401v2v2c4a091k2f3z0533484i3u351s191425470j2y4g1i3l1q0s2x4n1z3t1b' +
  '283q1d4d3e0x0d2t46413f310g122g2m1u074l3y0y3a04214j371g4f1m0q0n3m1y301l443v360l1x4h2a0f2r172u4b1r0b11153k26490r010w4m2q2h433s0h1c3d273947064245082z233o' +
  '1n4e1e2n0p3g3c192b0e2v4c3x1q132o0m481v1j2d1h3w2t0s4a0z351z3t221a324g072w243j4k0c020v2l3n2g4i1d3b0q2i144d381w402f4j0n2s122u05471o180k46341g3p44313i1p10' +
  '3z4n1t1l30203m2q0p1c4h1f2h092n160f4l2t2a2x4b3v1m0a0349351126431r193o0u0y3a0g4e210x45331s3y29373s04482v1i3n4j0r2o0m4k1x1d4f0d2l2b1k3h4c0j181z140i1p3j3b' +
  '2w1u47074127383x4m132e100b3l3244341h3w2j4a022s253t2m3q4b0s1b1n0l1f4d2z2x0w0h4l2343120q2g3k2f2u05481j0o1i4n1w39150e264j3c3g4c2p1q0a012c173v2y4i361c1o3p' +
  '0x3m4g2r2k2h470z2n0p3r1h371v0r144m40330k28084e2o3y22301e4k0n461r3i063e3h0g1y192s3u0w2w2b0q2d0f483o1b0y3a3l491w441g391s0b4h072z211k034j1f2p1m29184n4231' +
  '432a3s2t0j164d3j350s3f0v0i2f3c0z1u473w3d2v3x4a0c1z4f043q112g172x250p4l453m1x0938221a2m400e1q1l02334b440w2c3t3b0m1y1e4e303h4m100h2o27491h360r2u06263y12' +
  '152r3v482i4i311t0q1c210k0v2l4g1n083i2y194j2w1f0d1w004k3l1r3743341j3s2h2v4c3x110b4h1u0g3p1a0n2t4724410j461g2a2n443u05181z223g4n2p0t0y3c0f3j2g4a0w2x3n0a' +
  '2d3q36481b4f253y0h38284b32130k452c0p2z1k2u1d424d23430e2r1p10143i091y2o2f4j1i0m2l3f470s1v394g063o1o3e3r344l0q0x270l4e3a1903491f262y4i3x2h0g122e414c331a' +
  '2w1l3v2b0r1607481x2s0o1h351t3j44373s1m18201e3b0b4a462p132g3p2v0v3m4j0u2f1c002z47144b0h421w4h1u3w092n293y4k2t1i43323i041o172x4m0c2k2u3n0w1q0s0z244d2q0p' +
  '2230011d3o1534481v0j3u450d1s2r44312a1b0t1n1g4n3c0a2h4f0i3j2l3h1r194l38214j2w1106034c2p2610160e3q1z3d0x4e0m1u2z271a472s0r2d49350h3t433l0l3a1w4i2c324018' +
  '2m12053x2i461e2q233w150f1m4m3o0z2r4d1p0c2v1h08483i2f1c013s3b4g25411j394j33130o2b3g364k0q2g203n4a2p0s0y4n2l1r0a3u451d2t092x4b0v1v0u2u260k3k19442a0e113t' +
  '4h1i042230283a3y471a162h4e3m0r4f321l0p1z0x0n4m2n1x3f4c370b1s43351o180l1q4l023s2r2v3v07104j2e42051g3e292o1f3i0q15313q48234i3x1u2z1b44170h341y4g0v1m0c38' +
  '3g24094k1j2f492m1304462c0p412s0o4d1d3b3o4h1h210j2q16300d4n1t431r0s3l3d0y0g1z473w4a2w11061v1c4f32264228360w4j0q3h072l1i2g2o0n1f3y4l143q0f2j37014e1u3a3t' +
  '2u0h491y192x4m1x0r1b1n0x4b33402h452r3k120k3g482a1k27391h3m0a0z2y08471p224a3x003443250d3c1a4j311e1m0m2e2t3s180u440w0i3j2n461i2q3p2c2v4d04131q2w100b4c3v' +
  '153l49260p032i421f32172s2d4n3t3f0v0h381w4g0e2z231b290l353i1g0z483y2g05203q470s3d2u4b1p110c2f4i1d2l09144k0q3u2p430w3m1o2r44303k1s190j4f2b3a1l214j2x0f10' +
  '373x0o4m1y3h361h2h0r02334l241a4h1e3o1r0a15061u403e270k3s4c3b2v3v08181m2o0m124e3j220x450g2y0z26473l392d1k35483y432a0d2t1b283q2n0c4a2u1d1t0p3w00424n1v17' +
  '3f4b2p0h2g4g2409103d2f4j16310s2w4k3t2b1g440v2s0j230n1e1u4d3c4i0f343u1w3z4c2l0q2i203m13380b140i472z2h2x1i483i1p211a4f052t49023o1o180y2c2o3v0u2m0r4e1d3y' +
  '4625120d370x334l1x0m4h1h1q3b0p44360h411b3g1m1l0630270l3n2q19013s4m2n2g2v071y4j3k43312b110c2w481g1p3p3z1e0e4a2k3h044d3c1w3u0v351s451547260j2y2u3j231c09' +
  '0z4n1z0q392e3q4b0s3e29172s4k0a2o0o4e1f3t1n0x3m3a0d4i321u0l403f36121v4j21383x4g0t441i2z0i2h2x083i1y192f493r0610460w242t0r16472c0c2l283l4l3d1a4h1d3b1x0e' +
  '1q48021h3p2v4m13230h0z2q0p2g4c430x3j341t1426374d0u0n2r2a1b3t4a2w1z1f094431043w182e0g421g30032p3n111v4i0k3e3o1o2u4n3y1u0s221a470o2s0y2n1r0b4915062h3i3a' +
  '2f170d2y453g1l4e2b3800411e334j4f083s121w273u0v364843250q1i2r2m0h3x1p4k463q100a2i1n393k4b0r2x0f422c190l4g32131x21441c073b281f4a2q0p011j3w341t0w450c301y' +
  '0m4m2l1g3o2v0i263y4l160j472t1m0y3a3l1r4j2d4c3i1a0t4h172p1s0q293v35480a3f1e2z4d2g222w0h1h40140549311v001z3q0v3d2u4n0s3j1c2f4i3n2s102m4k192b09440e1u3t38' +
  '3h344e2h0p0k331o4f1k2o0o3x2411431d3c3o1q214j031i3l2x2a470r18163904481w3r4m2j0x0f0z414b2t2g3f4d071m304g1r12363w4a1g0n262l283n324l0q4h2b0s3e1b202p4n3t0l' +
  '460w3705422v4c0e102343082r133p4j2e0g2y192w3m470p2k3z4e1p3a0c290k35483i453s041x39001y1e3149222u4b0f12';
