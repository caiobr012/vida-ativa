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
const MODELOS=[
 {nome:'Braço, peito e pernas, semanas 1 a 4',mx:2,info:'Segunda a sábado, até 2 séries por exercício',nota:'Use cargas leves, em que ainda sobrariam 3 ou 4 repetições. No fim, caminhe rápido por 10 a 15 minutos. '+CUIDADO,fichas:FOCO1},
 {nome:'Braço, peito e pernas, semana 5 em diante',mx:9,info:'Segunda a sábado, cerca de 1 hora cada',nota:'Só passe para este se as 4 primeiras semanas foram sem dor. Pare quando ainda sobrariam 2 ou 3 repetições e aumente o peso aos poucos. No fim, caminhe rápido por 10 a 15 minutos. '+CUIDADO,fichas:FOCO},
 {nome:'Leve, em máquinas',mx:2,info:'Segunda a sábado, com pouca carga na coluna',nota:'Use cargas em que ainda sobrariam 4 repetições. No fim, caminhe 10 minutos em um ritmo que dê para conversar; na quarta, de 15 a 20. '+CUIDADO,fichas:LEVE}
].map(m=>({...m,fichas:m.fichas.map(([nome,dia,it])=>({nome,dias:[dia],tm:{n:Math.min(3,m.mx),d:75},it:it.map(([ex,n,d,meta,bi])=>({ex,n:Math.min(n,m.mx),d,meta,bi:bi||0}))}))}));
