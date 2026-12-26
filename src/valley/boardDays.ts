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
  'quietbell:anchors>cliffshrine',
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
  'charm:shrinetea>cliffshrine',
  'sevenstones:moor>mossgate',
  'sevenstones:moor>oldlord',
  'lastsnow:snowcut>steaminn',
  'lastsnow:snowcut>icehouse',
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
  'inflower:mossgate>shrinetea',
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
  'towels:bathhouse>combs',
  'towels:bathhouse>clothhall',
  'towels:steaminn>falconer',
  'peppers:saltstore>eelgrill',
  'peppers:teaship>kitchen',
  'peppers:sandals>terracefarm',
  'sleepydrum:drums>archers',
  'sleepydrum:drums>anchors',
  'sleepydrum:drums>saddlers',
  'stiffdragon:lanterns>clothhall',
  'stiffdragon:lanterns>needles',
  'stiffdragon:umbrellas>sake',
  'noodles:southinn>needles',
  'noodles:shrinetea>templetea',
  'noodles:eelgrill>barrels',
  'rattles:dikefarm>terracefarm',
  'rattles:terracefarm>shrinetea',
  'rattles:dikefarm>templetea',
  'newrope:ropewalk>mossgate',
  'newrope:ropewalk>teaship',
  'newrope:ropewalk>ink',
  'clappers:barracks>falconer',
  'clappers:barracks>oldlord',
  'clappers:falconer>ink',
  'seaweed:netloft>saltmaker',
  'seaweed:boatbuilder>rakes',
  'seaweed:saltmaker>saltstore',
  'soap:bonesetter>lakehut',
  'soap:steamfield>barracks',
  'soap:sandals>terracefarm',
  'lastautumn:maples>hayfarm',
  'lastautumn:maples>templetea',
  'lastautumn:maples>boatbuilder',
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
  'asannounced:fishhall>fanisland',
  'asannounced:sails>fanisland',
  'smallquake:clothhall>gonbei',
  'smallquake:ricestore>gonbei',
  'springcleaning:southinn>eelgrill',
  'springcleaning:icehouse>eelgrill',
  'onebigwave:saltmaker>riverfarm',
  'onebigwave:boatbuilder>riverfarm',
  'angrymountain:steamfield>terracefarm',
  'angrymountain:bonesetter>terracefarm',
  'invisiblearmy:barracks>steamfield',
  'invisiblearmy:archers>steamfield',
];
export const DAYS =
  '0y2q0a4n3r0m1s2t3q0w3i33250q1a2h3n364p192v3y4d1j1o223u4f0h3d481e1x0f3b0k4h2b43322x4a07111p471i1z41062f1c4s0r2l010x263g4c0n3t4g342g290b102r3v0l4k2c2p3l' +
  '4l3x213812154i1u3a0p2i180i4b2n20051h452y4e0d1m301d2u4r1w091b461r0s2s3o28134o353s0j2a1k4j3e4m40371s19144a390c1y00234h3m2o2e0h1i4s312m1f0e431q3k0v4f1v0u' +
  '49081c3t3c2w064n1o18163y242t0q2h0z3l4q0b2x1g3q4d0r273f114b0g030x4i361t2f3a481d3r0l3j1m19344k3z0p3d2614042s1z3w4e2z2c3n1l0o1h4c302g47370d1w1b21424g092q' +
  '4l0v2n0a1p0j331f2d45293g103o4o153v1u390s1702254p3s4j2b3c0h1a4d400m1y32222o073m463i0w4r2j2y491e442r0f2f3x2v05122h350z4q0q1n4n1g360r2l4a0g1x1b4m3p231k3b' +
  '14082p1z3w3k4f0e3d1q281d410k4h001s4s2t3z481i2604312u2a0v4e0t0n3t132g4b4o3q2d2n182z4g1c450p22344k0i10153v381p0b033h401u4p3j244d0s322w0w0l1v4c472c3n2r12' +
  '4l0d1m2y172f1h0o3p3e3a4i3r0z2k2m1e4q0a3y213u4r0h2o4j09441w1a273505113l0x491r0q2s014a1l371o461g2h413c160k3o2n264m1f0f301y0y2a2p0r4n2u0g1t3s4h3i4s182j3b' +
  '284f33431c4e402e380c1q1248072r14044b1m312x1h244o0s2o0m1j1x4i2w1d1u0d3z020w4r3e3m0z3q352g0p203t4p190j22393v4k06154g2t410u3j2b0r2p1a4d3y081v130n3n252y4c' +
  '472h0f303p4l0v0i1p3c293h0l4a101n172s4h45421e1t0q3a2v1g071z4n211b0o364q3x3349111w2d4f1l3w0s2z0w4s3s1q0y2q3l0e2c463o2g2n0a4m1i3e260k164b041u323k4i3b180t' +
  '28383y124o2f1c2u0h44034e1f1o2y2l2b4p0b3r220x2r4j093u4g341k1y0j1r193j4r27394a130p481g0g3d1v4l1d0r2p3x2m063t4q2h0z1m3q4d3f2e373m0c1a022s4s43234k0v081q31' +
  '2w0f4c25170m11352a41471h2o3r2k293a4h053w14381z0q4n003l4f1x1b4m1f2t1s0a2v0e264e102l402g190u0l49333p133z0o4b1o302f1i4j0h3c163b3v4p1w0x3m371t02461e2q3s2i' +
  '21174i2z0s0y2n4g1r0p202r114o3q4l342b440j42071m1g393i1j0b3d252w4a061u3w3x0w0n4r2y272o1d4q0d154h0i1y32483l0r1x1a011i434d3h3k2a092s182m043r12234k40382610' +
  '290q3c4f0x2u3y0c1p4c4m1e3m0k2k471c0h1o313i1h2t1z4n162h0e4s2n2x08214i44174b2e360p491r0b1l3o001s1d334e0m4p322c3v4j0v3t1w3b15054o3l3e3j114g2g2y2d0i1b3f43' +
  '46242p0s41224d0z38092v1i1u0j3w4l0f191y3a01350x4r1v2z4h1k1m0a2f1f0o2r4q144f3z3d26283r100q2o2m0h4a1p134k061a30454m2a34170t2u3p0c0v2h39483n0r23153v4s1z0l' +
  '0n40371t4n3k1h1q4p2y0z432s042i3x4j07123129353o4c1b470d3t3c1x1n4i1d2n0p034e2c3m2q3j1u0w4g3g0y3w0s2t2g0k49251g322e0g184b3z212v0e4r13164o081w3e203p1l4h3b' +
  '421e4q0a1p4l34063r1o4636440q1c2x4a0i2f3l0l4k2b102p270x3v4s3f001y193y392l4f0926122h1f0m2s412u1i1s054d1r2y480h1b4m0f231k3d14384i1m0c280r0v4r2o022a134n30' +
  '4j243m2n0p3k0k4b2t1v491g3o2g0u4e332e4518163a404g1u211a0n3t2q3u1d1o0d322v0w1q4p04270j374c1j3i1h081x2r47172b3c0b2f3z350z0s2x4h0g11230o4a3q311z2l254o3r0t' +
  '1n363l4q0q424s2s0v2h012p431v4d461g2c3b0a4l1e3e0e1p480h1t3g1b2w3x0924103j1y190533154i0l373w292y0w4n3m3a4b2d120c034f1k1o3s222m1f0d4p0y400r322g4e0m1u183c' +
  '202r4r0p1a14072q3v1q4k343o0a2j0x4g2z26452v4h04111x27391h3t0s174a0o2n414m2b2t0f1b023y4q231j2f2o08164c3k1e3d0q4o4733061p104j1i0i1t2y1n0j0v3l38492c3f0e12' +
  '00441w4f1c223b144s3r3u1f091y300z242p4d0r2w3q4i2h18283m360t4n46401q0h3e3i4g2r1s1a2m2a3t4p0b3x341d1m4k4l1g0l31450n4b112g3h2o2d3p100p3a480i1z19163n051v2s' +
  '4o0w3j1u0s291c4r2n0c2u071h4e2k21013v384q3z4j2512322f4h1e432z0y0h4f2h410k35493r1o153o1r0u2t2w0d3l171w221a2l064c4m0x260q3d473y390b1s3i1i4s310r034d1f2p2j' +
  '204i0g132y0m452c4a1814402s1m4n27364p0p3m4l0f3c1u1c2e3t104g3g2u3q0w4e0s011g4r302g3k1d1z340j3a0n2a113w162o054b2346371j1v092x0d432f4o0z2t3p0a1p032h1h3r4q' +
  '4m240h2n193x354k1s0q2w3v4s0t1b0v3l2b3e483j1339081w281e2q4h0k0y1o4f0e2y2l4a3q1q180o1l4n1y324j253w0r2s224d153n362v0w044c41491i3c072g47330g111x2z4i1f0b2i' +
  '2m1r0p1c3t3u174b1u0s2d2r4r103z42380v260l294o2p06441n3b0f4g1j483o0h1z3021003d1g4e4k352a1b0c3x4h0m121w4l1d2t3w0j14081p3m3h4640371t0q2x043r4p2f270x4a4532' +
  '490e1m18393i344f11230o4i2c1k2q0y250k3y2n4m3l091y1c2u3q1i1x0r2h3v024s2y16361u4q0b4n1e2r3s0u3a1r194j053x0z243c0p284g2p441b2d330g134d0w483p1z31470j3f2a3n' +
  '2v1h4c0c2g22173t2m4b154h263b413j3d1f0f1q2f4o3u100h2o0n3y4r2k1n0x4f0s3000452s1a1w2x1g074p21164e3m2n0q4l2c0d3e190l4k371s1j293z4a042q460v0i1o322w4i3o121v' +
  '201e344n0a3k081r2r1c4m2b3r2y0t39400m1u4q153v3d0p2h2e061h4d300y4s1m3l0e220x4938442l4h3p1l0r034o1f2t1x4l330h24114j2p1z411a283t071g3a3i4b100b2g4e0o3m362j' +
  '2u4g0w3w0s2f47052s45172c35024p14260j4c322z1h4r0q1q3k1d1t3g4n0n3y1v2n1b2v4a0813232h0d3e3s0z4k402b19394m0x381y0c48343o2i0r270l4s43312x1i3l064d461r0p1e2o' +
  '0y1o4f0f3z2l171u4q093u25124b3h2d0g3c411a214o013r372w3q0w2g0a3j1d2t1x4i0k4r1m2y3m163y2a3b0u0m26334g10490i1b321z024a36113w2f4e1h2u05283t2q194h422n1k4n0q' +
  '22150d2r4p1p4j353p0b470v0g1v3a1c48071t3v201i4c310l273x3f1f0s2e134f2p41143d3l0e2h4l042t44212m0h171o3s3i1u38091a0o342b4q1j2z1g3q4d1z014b243b3w2v0w4s0p1q' +
  '461d3e230j0y2s4i3z1w2o4k0i182j2l4g1c430a294e40370r15052g4p2y3a0v3t0n1m4m1f0k26302w0f1y3o1k3k1r120h4o4j2p3m1t0q2f3v4r102r034h2a3c192h491i2n0c164a3r0s2i' +
  '4l040x1o31223b421e0e2z07451x4d473y0p1s2t0m2b18334n2u4c0a1l3n272o1h3p0r00131p4s302d4b363s1a3a0z431v4f3i1d1u3d0914254q3h0j4k0v3l061m4m2c3x350c204i0g122y' +
  '0o3q1b232q2m4g400s2g2f460d3e1j3k081i2r4o1q38483m102w0k4r2619391e1y3w4j283r11344e1n4h1a410t21014a0x3d4l2s2h0q44163y2b2n0h3i1g2o4p1w0n3p1s324n0l2z1r4s1l' +
  '29173n370b49250f133b4d1d3t023e0z1m0p334f2v0v071v3z141u04453g2e0r4b311b2m0i1p3v4c47402a0j2y480e26192q3j114i2g0q0y4q3l352i034o1h3o2r15094r1z302f1c4k383r' +
  '2x0w4e061x224m1f0h3c2w4h1k240c0k4a2c0z2n461r13390p271i4s0s3m4j2s1y3w1a2h0v0o4g323x49361w0u2v1e264p0b164n2p1o3s2l4i05181t283q4d0d2y2100442t1g4k083v1j3d' +
  '1q3l340m103a2d4f120a1n0x4b0g2q42371s190l15063r314o4l1f432g3f2u3p1v4e0r1c480f1z2r3k1i4q233b02352a3m4c470i1u183c2f3z0n1l364m254111090y1m4g2p0k290q444h2t' +
  '3j4r2n0e1p3u1h2c300s14044a3t2k2x170h4p1w390w4j240b204f343l102149082s133x1e3e0p2e463v2b0t1b16404n1t31011i4s3r2o0x0o262y4q2h4i0z380r2v1r43054d283q0f3h12' +
  '4l331y3w0l2l4b1u3z194r1o2t1g0c4k073c231c001x4g0v3t3i061k3a2f2w1d0d414e482p0g132g294o37440q153o350j1m2x3y4p0a1q172a3n0m3g3j244c301b201f400s3b224705102s' +
  '490w3d0h1w143809432h4m1r0p3p1l3x1h0n4s2n014a263s2q422c394h0r2e4q2y1d3v1c4j331o0b3k36182j4n460e111p322u1g0k1x452o480v1t3m0y1y084d2r273b4i043w2m3q1j230s' +
  '2f034f3t3e172a3y2z0a2w1e4p0f2g4o340m3l134k0g1z311a0x4b3j243h4h3o1u100q1n1i3c073r282q19404e212l1f0e3z152t4r1v0l2d3v4g2y0u1c4j1r43374l353m0i2h021h254c30' +
  '47392b110p3i4a2o0r182u060w4d2k0j492s1o41223x0n1d3d2m3q4i1y0c0z361s0d4n144f330h444m1l3a091w4k04123w2g2v4b260q1b461g1p3t3e29173l2n0a0y4q2c3y2r2f4e2z1e0t' +
  '030v1u4s314o353p0o1z2w3v081x1a160l4h38454805181m3r273g114g0f4l2p3m0s23004p2y1f1q3k2b2s0x0b424a391w10150k4r1s3249343o1k1y2e373w4i1b1n2o1h0i3s222l1d4q0e' +
  '3j4c2t0p1p470w2h3d0c4m0743173f2x4f1u12412u2a3n4d0r0m1z313p1a213a1g4j0g0y1v4b043x281j2n4s0j164n2p24442f014g3r3c2v091o184e463m132g2y401e0h4p234l1i2r0q2i' +
  '1q104833064o0v0o4532144f0f3b26271c4r3e0a03174h381m2o4k1l410s202s4a3z122m1h0k1w4q4m35052h3t4d0w0n3l1t3u0d2b311a2z4i3q1p0u3k1d2q224n2836113y0p154b250c39' +
  '491i1z3s2t4e072n2d19473v1u0r3h0x3p023c1v2u1f0e4c2g3i1r2y4s0j1c4j342c0b0z374p0q3m164o40322j0o4g263w12293z0v0i2r4l1g083d1x3a481e430d2f172p3j4r46062h3l10' +
  '140k3g1y3t00112a3v30212v4h3x0s4k331o0p1b2l1i1s0h4d0n4a25443b49361l1w092e3e040w4n0y4s2s3n1q2w3o0l181z2x1f4i3r0a271a344f3w164e1u453f031g26412n4m3y2b0r3a' +
  '1n4b0i1032222o4j0e3p0m4q2y2g1e2f0x47370u1r134g3m0q2919082t4c14404o3c0c2v4r1o0h1c4l1h2106442m4a3t0s2i3i0v2q2c4d0z3l354f1t3z0236111x0k1d1y4k2r1n3b094p3o' +
  '2z0f231j4546052h2n18152p244n0p4h1u0g301b013r381p134e3j100b2a0n2t4g0w2k48073d1v3v2w4b3x190r42260l2y4q2d0d3m1e394m1i1m313q2m044i1k1t271a4s2q3t21140h334d' +
  '491r122s0q3k2c17093c4j0v0s412g2f4o3u360t2u1u1g4p0a470j2p3p1z4l1f0e1o30291c4r3l340z3e233y050o4a3r113f3i0x374c1x033a4h25192x4f1q430p202r1d400k2l1h2b4q0b' +
  '2e0g1j4n352h483o1332283t10074b211b463v3c0m451v0w3b4k262y0r3n151r4s0u3z2w1f4i0l1m4m2a0d12312f42044a2n';
