// Treinos prontos. Cada exercício: [id, séries, intervalo em segundos, meta, junto com o próximo].
const FOCO=[
 ['Peito e tríceps',1,[['supino',3,90,'8 a 12 repetições'],['inclinado',3,75,'8 a 12 repetições'],['crossover',3,60,'12 a 15 repetições'],['pulley_corda',3,60,'10 a 15 repetições'],['frances_polia',2,60,'10 a 15 repetições']]],
 ['Pernas: parte da frente',2,[['agachamento',3,120,'8 a 12 repetições'],['legpress',3,90,'10 a 15 repetições'],['extensora',3,60,'10 a 15 repetições'],['panturrilha',3,45,'10 a 15 repetições'],['prancha',3,45,'20 a 40 segundos']]],
 ['Costas, bíceps e antebraço',3,[['puxada',3,90,'8 a 12 repetições'],['remadabaixa',3,75,'8 a 12 repetições'],['rosca_w',3,60,'8 a 12 repetições'],['roscamartelo',3,60,'10 a 12 repetições'],['fazendeiro',3,60,'20 a 40 segundos']]],
 ['Peito e ombro',4,[['supino_maq',3,75,'8 a 12 repetições'],['peckdeck',3,60,'12 a 15 repetições'],['desenvolvimento',3,75,'8 a 12 repetições'],['elevlateral',3,60,'12 a 15 repetições'],['facepull',2,60,'12 a 15 repetições']]],
 ['Pernas: posterior e glúteo',5,[['romeno',3,90,'8 a 12 repetições'],['flexora',3,60,'10 a 15 repetições'],['pelvica',3,90,'8 a 12 repetições'],['pantsentado',3,45,'12 a 20 repetições'],['abdominal_polia',3,45,'10 a 15 repetições']]],
 ['Braços completos',6,[['rosca_polia',3,60,'10 a 15 repetições',1],['pulley_v',3,60,'10 a 15 repetições'],['scott_maq',3,60,'10 a 12 repetições'],['triceps_maq',3,60,'10 a 12 repetições'],['rosca_inversa',2,60,'10 a 15 repetições'],['rosca_punho',3,45,'12 a 20 repetições',1],['rosca_punho_inv',3,45,'15 a 20, bem leve']]]
];
// no primeiro mês, agachamento segurando um halter e terra romeno só com a barra
const FOCO1=FOCO.map(([n,d,it])=>[n,d,it.map(x=>x[0]==='agachamento'?['goblet',x[1],90,'10 a 12, halter leve']:x[0]==='romeno'?['romeno',x[1],90,'10 a 12, só a barra']:x)]);
// LEVE: só máquinas, polias e apoio, sem barra nas costas, sem peso do chão e sem flexão da coluna com carga.
const LEVE=[
 ['Peito e tríceps',1,[['supino_maq',3,90,'10 a 15 repetições'],['inclinado_maq',3,90,'10 a 15 repetições'],['peckdeck',2,75,'12 a 15 repetições'],['pulley_corda',3,75,'10 a 15 repetições'],['triceps_maq',2,75,'10 a 15 repetições']]],
 ['Pernas: parte da frente',2,[['legpress_horizontal',3,90,'10 a 15, sem descolar o quadril'],['extensora',3,75,'10 a 15 repetições'],['adutora',2,75,'12 a 15 repetições'],['pantsentado',3,60,'12 a 20 repetições']]],
 ['Caminhada e centro do corpo',3,[['birddog',3,45,'6 a 8 de cada lado, devagar'],['inseto',3,45,'6 a 8 de cada lado, devagar'],['prancha',3,60,'10 a 30 segundos'],['ponte',3,60,'10 a 15 repetições']]],
 ['Costas, bíceps e antebraço',4,[['puxada_neutra',3,90,'10 a 15 repetições'],['remada_maq',3,90,'10 a 15, peito no apoio'],['scott_maq',3,75,'10 a 15 repetições'],['rosca_inversa_polia',2,75,'10 a 15 repetições'],['rosca_punho',2,60,'12 a 20, sentado']]],
 ['Pernas: posterior e glúteo',5,[['flexora_sentada',3,75,'10 a 15 repetições'],['abdutora',3,75,'12 a 15 repetições'],['pelvica_livre',3,75,'10 a 15, sem peso'],['pantsentado',2,60,'12 a 20 repetições']]],
 ['Braços e peito leve',6,[['crossover',2,75,'12 a 15 repetições'],['rosca_polia',3,75,'10 a 15 repetições'],['pulley_v',3,75,'10 a 15 repetições'],['scott_maq',2,75,'10 a 15 repetições'],['rosca_punho',3,60,'12 a 20, sentado'],['rosca_punho_inv',2,60,'15 a 20, bem leve, sentado']]]
];
const CUIDADO='Nada deve doer nas costas: se doer, pare o exercício. Se você já teve problema de coluna, mostre este treino ao médico ou fisioterapeuta antes de começar.';
// CALISTENIA: três níveis, com barra, paralelas e chão
const CAL1=[
 ['Calistenia A: empurrar e pernas',1,[['flexao_inclinada',3,75,'8 a 12 repetições'],['agach_livre',3,60,'12 a 15 repetições'],['suporte',3,60,'10 a 20 segundos'],['stepup_livre',2,60,'8 a 10 de cada lado'],['prancha',3,45,'20 a 30 segundos']]],
 ['Calistenia B: puxar e centro',3,[['suspensao',3,60,'15 a 30 segundos'],['remada_invertida',3,75,'8 a 10 repetições'],['escapular',3,60,'6 a 10 repetições'],['ponte',3,45,'12 a 15 repetições'],['inseto',3,45,'8 de cada lado, devagar']]],
 ['Calistenia C: corpo todo',5,[['flexao_joelhos',3,75,'8 a 12 repetições'],['barra_negativa',3,90,'3 a 5, descendo em 5 segundos'],['afundo_livre',3,60,'8 a 10 de cada lado'],['ra',3,60,'5 a 15 segundos'],['flexao_toque',3,45,'8 a 10 de cada lado']]]
];
const CAL2=[
 ['Empurrar',1,[['paralelas_triceps',4,90,'6 a 10 repetições'],['flexao_declinada',3,75,'8 a 12 repetições'],['flexao_pike',3,75,'6 a 10 repetições'],['parada_parede',3,60,'20 a 40 segundos'],['flexao_diamante',2,60,'8 a 12 repetições']]],
 ['Puxar',2,[['barrafixa',4,120,'4 a 8 repetições'],['barrafixa_supinada',3,90,'5 a 8 repetições'],['remada_invertida',3,75,'10 a 12 repetições'],['joelhos_barra',3,60,'8 a 12 repetições'],['suspensao',2,60,'30 a 45 segundos']]],
 ['Pernas',4,[['pistol_caixa',3,75,'5 a 8 de cada lado'],['cossaco',3,60,'6 a 8 de cada lado'],['nordica_reversa',3,60,'6 a 10 repetições'],['ponte_uni',3,60,'10 a 12 de cada lado'],['panturrilha_livre',3,45,'15 a 20 repetições']]],
 ['Corpo todo e habilidades',5,[['l_grupado',4,60,'10 a 20 segundos'],['ra',3,60,'15 a 30 segundos'],['barrafixa_neutra',3,90,'5 a 8 repetições'],['flexao_pseudo',3,75,'5 a 8 repetições'],['canoa',3,45,'20 a 30 segundos']]]
];
const CAL3=[
 ['Planche e empurrar',1,[['planche_grupada',5,90,'8 a 15 segundos'],['flexao_parada',4,120,'3 a 6 repetições'],['flexao_pseudo',4,90,'6 a 10 repetições'],['paralelas',3,90,'10 a 15 repetições'],['l_sit',4,60,'10 a 20 segundos']]],
 ['Front lever e puxar',2,[['front_grupado',5,90,'8 a 15 segundos'],['muscle_up',4,150,'1 a 4 repetições'],['barra_arqueiro',3,120,'3 a 5 de cada lado'],['barra_l',3,90,'5 a 8 repetições'],['pes_barra',3,75,'6 a 10 repetições']]],
 ['Pernas',4,[['agach_unipodal',4,90,'5 a 8 de cada lado'],['camarao',3,90,'5 a 8 de cada lado'],['nordica',3,90,'3 a 6 repetições'],['afundo_salto',3,75,'8 a 10 de cada lado'],['panturrilha_livre',3,45,'20 repetições']]],
 ['Equilíbrio e centro do corpo',5,[['parada_livre',5,75,'10 a 30 segundos'],['flexao_arqueiro',3,90,'5 a 8 de cada lado'],['dragon_flag',3,90,'3 a 6 repetições'],['limpador',3,60,'8 a 10 de cada lado'],['canoa',3,45,'30 a 45 segundos']]]
];
const AQC='Aqueça 5 minutos com polichinelo, minhoca e barra escapular. ';
const MODELOS=[
 {nome:'Braço, peito e pernas, semanas 1 a 4',mx:2,info:'Segunda a sábado, até 2 séries por exercício',nota:'Use cargas leves, em que ainda sobrariam 3 ou 4 repetições. No fim, caminhe rápido por 10 a 15 minutos. '+CUIDADO,fichas:FOCO1},
 {nome:'Braço, peito e pernas, semana 5 em diante',mx:9,info:'Segunda a sábado, cerca de 1 hora cada',nota:'Só passe para este se as 4 primeiras semanas foram sem dor. Pare quando ainda sobrariam 2 ou 3 repetições e aumente o peso aos poucos. No fim, caminhe rápido por 10 a 15 minutos. '+CUIDADO,fichas:FOCO},
 {nome:'Leve, em máquinas',mx:2,info:'Segunda a sábado, com pouca carga na coluna',nota:'Use cargas em que ainda sobrariam 4 repetições. No fim, caminhe 10 minutos em um ritmo que dê para conversar; na quarta, de 15 a 20. '+CUIDADO,fichas:LEVE},
 {nome:'Calistenia: começo',mx:3,info:'Segunda, quarta e sexta, cerca de 40 minutos',nota:AQC+'Quando chegar ao número maior de repetições em todas as séries, troque pelo exercício seguinte: flexão no banco, com joelhos, no chão; barra negativa, barra fixa. '+CUIDADO,fichas:CAL1},
 {nome:'Calistenia: intermediário',mx:4,info:'4 dias na semana. Para quem já faz 4 barras e 10 flexões',nota:AQC+'Pare com 1 ou 2 repetições sobrando. '+CUIDADO,fichas:CAL2},
 {nome:'Calistenia: habilidades',mx:5,info:'4 dias na semana. Para quem já faz 10 barras e 15 paralelas',nota:AQC+'Comece pela habilidade, com o corpo descansado, e pare quando a posição piorar. Dor no cotovelo, no punho ou no ombro é sinal para parar. '+CUIDADO,fichas:CAL3}
].map(m=>({...m,fichas:m.fichas.map(([nome,dia,it])=>({nome,dias:[dia],tm:{n:Math.min(3,m.mx),d:75},it:it.map(([ex,n,d,meta,bi])=>({ex,n:Math.min(n,m.mx),d,meta,bi:bi||0}))}))}));
