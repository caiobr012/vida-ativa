// Medidas caseiras em gramas. A primeira regra que combina com o nome vale para o alimento.
// Fonte principal: Silva, M. R. Medidas caseiras. Faculdade de Nutrição, Universidade Federal de Goiás (peso já sem casca e caroço).
// Latas, garrafas, taças e doses seguem o volume da embalagem.
// Regras marcadas com ~ são estimativas usuais, sem valor na tabela.
const MEDIDAS=(()=>{
const COPO='copo americano:165;copo duplo:240';
const R=[
// cereais, massas e pães
['^arroz (branco|integral|japones).*cozid|^arroz carreteiro|^baiao','colher de sopa cheia:25;colher de sopa rasa:18;~colher de servir:50;escumadeira pequena rasa:50'],
['^bolinho de arroz|^croquete','~unidade:30'],
['^macarrao.*(cozid|bolonhesa)|^yakisoba','~pegador:110;prato raso:155;prato fundo:230'],
['^macarrao instantaneo','~pacote:80'],
['^lasanha.*cozid','porção pequena:90;porção média:200;porção grande:430'],
['^nhoque','porção pequena:100;porção média:200;unidade:7,5'],
['^aveia em flocos|^farelo de aveia','colher de sopa cheia:7,5;colher de sopa rasa:5,5'],
['^granola','colher de sopa cheia:14;colher de sopa rasa:11'],
['^(cereal matinal|flocos de milho)','colher de sopa cheia:6;~xícara de chá:30'],
['^pao frances','unidade:50;unidade grande:70'],
['^pao de forma integral|^pao (multigraos|de centeio)','fatia:30'],
['^pao de forma|^pao italiano','fatia:25'],
['^pao de queijo assado','unidade média:30;unidade pequena:20;unidade grande:80'],
['^pao (de hamburguer|sirio|sovado|de soja|folha)|^bagel|^tortilha','~unidade:60'],
['^torrada de pao','fatia média:5;fatia grande:10'],
['^croissant|^donut','~unidade:60'],['^(panqueca|waffle)','~unidade:40'],
['cream cracker','unidade:7,5'],['maisena$','unidade:5'],['recheado com (chocolate|morango)','unidade:14'],['wafer','unidade:7,5'],['^cookie','~unidade:16'],
['^bolo de|^cheesecake','fatia média:50;fatia fina:30;fatia grande:80'],
['^pizza','~fatia (1/8 da pizza):107'],
['^pipoca','copo duplo cheio:9,5;prato fundo raso:30;prato fundo cheio:60'],
['^tapioca','unidade média:100;unidade pequena:65;unidade grande:120'],
['^pamonha','unidade média:200'],['^cuscuz|^quinoa cozida','~colher de sopa cheia:25'],
['^farofa|^farinha de mandioca','colher de sopa cheia:15;colher de sopa rasa:10'],['^farinha de trigo','colher de sopa cheia:20;colher de sopa rasa:15'],
// salgados e lanches
['^coxinha','unidade:105;unidade de festa:25'],['^quibe (frito|assado)','unidade média:50;unidade grande:85;unidade de festa:22'],['^empada','unidade média:55;unidade de festa:20'],
['^acaraje','~unidade:100'],['^pastel de.*frito','~unidade média:60'],
['^hamburguer no pao|^x-burger \\(|^x-salada','~unidade:120'],['^x-burger duplo|^sanduiche','~unidade:170'],['^nuggets','~unidade:16'],['^batata frita de lanchonete','~porção pequena:70;~porção média:110;~porção grande:150'],
// leguminosas
['^feijao (carioca|preto|jalo|rajado|rosinha|roxo|fradinho) cozido','concha média cheia:160;concha pequena cheia:120;concha grande cheia:190;colher de sopa cheia:25'],
['^feijoada|^dobradinha|^feijao tropeiro','~concha média cheia:160'],
['^lentilha cozida','colher de sopa cheia:20;~concha média cheia:160'],['^grao-de-bico cozido','colher de sopa cheia:15'],['^ervilha (enlatada|verde)','colher de sopa cheia:25;colher de sopa rasa:15'],
// tubérculos, legumes e verduras
['^batata inglesa cozida|^batata assada','unidade média:120;unidade pequena:60;unidade grande:250'],['^batata inglesa frita','escumadeira média rasa:30;escumadeira pequena rasa:20'],['^batata chips','porção média:25;porção grande:40'],
['^pure de batata','colher de sopa cheia:35;colher de sopa rasa:25'],['^batata-doce cozida','colher de sopa cheia:20;colher de sopa rasa:12'],['^batata-baroa.*cozida','~colher de sopa cheia:25'],
['^mandioca cozida','colher de sopa cheia:37;colher de sopa rasa:22'],['^mandioca frita','porção média:75;porção grande:120'],['^cara cozido','colher de sopa cheia:27'],['^inhame','~colher de sopa cheia:36'],
['^polenta','pedaço médio:20;pedaço grande:30'],['^milho verde (cozido|em conserva|cru)','colher de sopa cheia:23;colher de sopa rasa:17'],
['^abobora.*(cozida|refogada)|^quibebe','colher de sopa cheia:27;colher de sopa rasa:20'],['^abobrinha.*cozida','colher de sopa cheia:20'],['^abobrinha.*refogada','colher de sopa cheia:23'],
['^alface americana','folha média:19;folha grande:24;pires de chá:36'],['^alface','folha média:8,5;pires de chá:20'],['^rucula','pires de chá cheio:22;pires de chá raso:10'],['^agriao|^espinafre cru','pires de chá:32'],
['^couve manteiga refogada','colher de sopa cheia:15'],['^almeirao refogado|^espinafre refogado','~colher de sopa cheia:15'],['^couve manteiga crua','pires de chá:25'],['^couve-flor cozida','colher de sopa cheia:16;pires de chá:100'],
['^brocolis cozido','colher de sopa cheia:13;pires de chá:50'],['^berinjela cozida','colher de sopa cheia:30'],['^beterraba cozida','fatia média:30;colher de sopa cheia:20'],['^beterraba crua','colher de sopa cheia (ralada):11'],
['^cenoura cozida','colher de sopa cheia:22'],['^cenoura crua','colher de sopa cheia (ralada):11'],['^cebola','fatia média:8;colher de sopa cheia (picada):14;unidade média:110'],['^chuchu cozido','colher de sopa cheia:20'],
['^pepino','fatia fina:3;colher de sopa cheia (picado):10'],['^pimentao','colher de sopa cheia (picado):14;unidade média:126'],['^quiabo','colher de sopa cheia:20'],['^repolho','pires de chá:60'],['^vagem','colher de sopa cheia:15'],
['^tomate (salada|com semente)','unidade média:100;fatia média:13;unidade pequena:70;colher de sopa cheia (picado):24'],['^azeitona preta','unidade:4'],['^azeitona verde','unidade:4,5'],['^palmito','unidade média:17;colher de sopa cheia (picado):30'],
// frutas
['^abacate','unidade média:300;unidade pequena:145;~colher de sopa cheia:45'],['^abacaxi$','fatia média:90;fatia fina:50;fatia grande:120'],['^ameixa$','unidade média:70;unidade pequena:35'],
['^banana prata','unidade média:75;unidade pequena:55;unidade grande:90'],['^banana nanica','unidade média:100;unidade pequena:63;unidade grande:132'],['^banana maca','unidade média:60'],['^banana da terra','unidade média:100'],['^banana ','~unidade média:60'],
['^caju$','unidade média:70;unidade grande:90'],['^caqui','unidade média:120;unidade grande:140'],['^figo$','unidade média:40'],['^goiaba (branca|vermelha)','unidade média:195;unidade grande:230'],['^jabuticaba','unidade média:4'],['^kiwi','unidade média:80'],
['^laranja','unidade média:150;unidade pequena:100;unidade grande:200'],['^maca (fuji|argentina)','unidade média:120;unidade pequena:74;unidade grande:140'],['^mamao papaia','fatia média:90;fatia grande:155;unidade média:420'],['^mamao formosa','fatia média:200;fatia fina:100'],
['^manga tommy','unidade média:290;unidade pequena:210;unidade grande:390'],['^manga (palmer|haden)','unidade média:380;unidade pequena:270'],['^maracuja$','unidade:50'],['^melancia','fatia média:300;fatia fina:185;fatia grande:500'],['^melao','fatia média:160;fatia fina:75;fatia grande:300'],
['^tangerina ponca','unidade média:150;unidade pequena:110;unidade grande:210'],['^mexerica','unidade média:100;unidade pequena:80;unidade grande:132'],['^morango','unidade média:15;unidade grande:25'],['^pera','unidade média:160;unidade pequena:140;unidade grande:220'],['^pessego aurora','unidade média:50;unidade grande:80'],
['^uva italia','unidade:12'],['^uva rubi','unidade:15'],['^uva-passa','colher de sopa cheia:16;colher de sopa rasa:11'],['^polpa de acai|^acai com|polpa congelada','~pacote de polpa:100'],
// carnes, peixes e ovos
['^carne moida','colher de sopa cheia:20;colher de sopa rasa:15'],['^costela bovina assada','pedaço médio:40;pedaço grande:60'],['^maminha grelhada','fatia média:95;fatia pequena:65'],['^picanha.*grelhada','fatia média:60;fatia grande:100;fatia pequena:36'],
['grelhad.*carne bovina|^figado bovino grelhado|^bife','bife médio:80;bife pequeno:60;bife grande:120'],['^almondegas','unidade média:40;unidade pequena:20;unidade grande:50'],['^hamburguer bovino','unidade:42'],
['^peito de frango.*grelhado','filé médio:85;filé pequeno:60'],['^peito de frango.*(cozido|assado)','unidade média:120;unidade pequena:80;unidade grande:170'],['^file de frango a milanesa','filé médio:85'],['^coxa de frango','unidade média:50'],['^sobrecoxa de frango','unidade média:70;unidade pequena:50;unidade grande:95'],['^asa de frango','unidade:27'],
['^frango (moido|com acafrao)|^estrogonofe|^salpicao','~colher de sopa cheia:30'],['^costela de porco','unidade média:25;unidade grande:40'],['^bisteca','~unidade média:90'],['^linguica','~gomo:60;porção média:80'],['^salsicha','unidade:45'],
['^bacon|^toucinho frito','~fatia:10;colher de sopa cheia:20'],['^presunto|^apresuntado','fatia fina:15;fatia média:30'],['^mortadela','fatia fina:15;fatia média:25'],['^salame','fatia média:4'],['^peito de peru','fatia fina:15'],
['^atum (em|conserva)','colher de sopa cheia:32;colher de sopa rasa:24'],['^sardinha em','unidade:40'],['^(tilapia assada|salmao.*grelhado|truta|bacalhau fresco|pescada.*frit|merluza.*(assado|frito)|abadejo.*(assado|grelhado))','filé médio:130;filé pequeno:80'],['^(cacao posta|pintado|corvina).*(cozida|grelhado|assad)','posta pequena:120;posta média:220'],['^camarao (cozido|empanado)','~unidade média:10'],
['^ovo (cozido|cru|poche)','unidade média:50;unidade grande:60'],['^ovo (frito)','unidade:45'],['^ovo mexido|^omelete','porção (1 ovo):40'],['^clara','unidade grande:30;unidade pequena:20'],['^gema','unidade grande:20;unidade pequena:10'],['^ovo de codorna','unidade:12'],
['cozid.*carne bovina|assad.*carne bovina|^peito bovino|^lombo de porco|^pernil|^pato|^peru|^carne de cordeiro|^frango (inteiro|caipira)','~pedaço médio:80'],
// leites, queijos e gorduras
['^leite em po integral','colher de sopa cheia:12;colher de sopa rasa:9'],['^leite em po desnatado','colher de sopa cheia:8;colher de sopa rasa:4'],['^leite condensado','colher de sopa cheia:30;colher de sopa rasa:18'],['^leite de coco|^creme de leite','colher de sopa cheia:14'],['^leite fermentado','~frasco:80'],
['^(leite|bebida (de|lactea))',COPO],['^iogurte','copo americano:180;~pote:170;~colher de sopa cheia:20'],['^queijo mucarela','fatia fina:15;fatia média:30'],['^queijo minas frescal','fatia média:30;fatia fina:20'],['^queijo parmesao','colher de sopa cheia:15;colher de sopa rasa:7'],['^ricota','fatia média:34;fatia fina:10'],
['^queijo cottage|^cream cheese','~colher de sopa cheia:25'],['^queijo petit','~pote:45'],['^queijo prato','fatia fina:15;fatia média:25'],['^queijo','~fatia fina:15;~fatia média:25'],
['^(manteiga|margarina)','colher de sopa rasa:15;~colher de chá:5'],['^azeite','colher de sopa:10'],['^oleo','colher de sopa:8'],['^maionese','colher de sopa cheia:25;colher de sopa rasa:15'],['^(mostarda$|molho barbecue)','~colher de sopa cheia:30;~colher de sopa rasa:18'],['^ketchup','colher de sopa cheia:30;colher de sopa rasa:18'],['^(molho|extrato|pure de tomate|homus|tahine|chantilly)','~colher de sopa cheia:20'],['^shoyu','~colher de sopa:15'],
['^(farinha|fecula|polvilho)','~colher de sopa cheia:15'],['^(melado|xarope de bordo)','~colher de sopa:20'],
// castanhas e sementes
['^amendoim','colher de sopa cheia:22;colher de sopa rasa:15'],['^castanha-do-brasil','unidade média:4'],['^castanha-de-caju|^mix de castanhas','colher de sobremesa cheia:15;~unidade:2'],['^amendoa','~unidade:1,2'],['^nozes','~unidade:5'],['^pasta de amendoim','~colher de sopa cheia:20'],['^(chia|linhaca|gergelim|semente)','~colher de sopa:10'],
// açúcares e doces
['^acucar','colher de sopa cheia:16;colher de sopa rasa:13;~colher de chá:4'],['^mel ','colher de sopa cheia:15;colher de sobremesa cheia:10'],['^achocolatado','colher de sopa cheia:14;colher de sopa rasa:8,5'],['^geleia de frutas','colher de sobremesa cheia:24;colher de sobremesa rasa:16'],['^doce de leite','colher de sopa cheia:35;colher de sopa rasa:25'],['^goiabada','fatia média:40;fatia fina:30'],['^rapadura','pedaço médio:40;pedaço pequeno:25'],
['^chocolate','~quadradinho:5;~barra pequena:25'],['^sorvete','bola pequena:45;bola grande:100'],['^pacoca','~unidade:15'],['^pe de moleque','~unidade:20'],['^quindim','~unidade:50'],['^barra de granola','~unidade:22'],
// bebidas e suplementos
['^cafe expresso','~xícara de café:50'],['^cafe sem','xícara de café:50;copo americano:153'],['^cha ','~xícara de chá:200;copo americano:155'],['^refrigerante','copo americano:160;copo duplo:230;lata:350;garrafa pequena:600'],['^energetico','lata:250;lata grande:473'],['^agua de coco','copo americano:155;caixinha:200'],['^(suco|caldo de cana)(?!.*concentrado)','copo americano:167;copo duplo:238'],['^bebida isotonica','garrafa:500'],['^agua tonica','lata:350'],
['^cerveja','lata:350;long neck:355;garrafa:600'],['^vinho','taça:150'],['^(cachaca|vodca|uisque|saque)','dose:50'],['^(whey|proteina)','~medidor (scoop):30']
].map(([r,m])=>[new RegExp(r),m.split(';').map(x=>{const e=x[0]==='~',[l,g]=x.replace('~','').split(':');return{l,g:+g.replace(',','.'),e:e?1:0}})]);
return nome=>(R.find(([r])=>r.test(nome))||[0,[]])[1]})();
// ['fatia média',2] vira "2 fatias médias"; ['fatia média',.5] vira "½ fatia média"
const medT=([l,c])=>{const i=Math.floor(c),n=c%1===.5?(i||'')+'½':nf(c,2);if(c<2)return n+' '+l;const[,a,p]=l.match(/^([^(]*)(.*)$/);let de=0;
 return n+' '+a.replace(/\S+/g,w=>{if(w==='de'){de=1;return w}if(de){de=0;return w}return/ão$/.test(w)?w.slice(0,-2)+'ões':/[rz]$/.test(w)?w+'es':/s$/.test(w)?w:w+'s'})+p};
