// Treinos prontos. Cada exercício: [id, séries, intervalo em segundos, meta, junto com o próximo].
const VOLTA=[
 ['Peito e tríceps',1,[['supino',3,90,'8 a 12 repetições'],['inclinado',3,75,'8 a 12 repetições'],['crossover',3,60,'12 a 15 repetições'],['pulley_corda',3,60,'10 a 15 repetições'],['frances_polia',2,60,'10 a 15 repetições']]],
 ['Pernas: parte da frente',2,[['agachamento',3,120,'8 a 12 repetições'],['legpress',3,90,'10 a 15 repetições'],['extensora',3,60,'10 a 15 repetições'],['panturrilha',3,45,'10 a 15 repetições'],['prancha',3,45,'20 a 40 segundos']]],
 ['Costas, bíceps e antebraço',3,[['puxada',3,90,'8 a 12 repetições'],['remadabaixa',3,75,'8 a 12 repetições'],['rosca_w',3,60,'8 a 12 repetições'],['roscamartelo',3,60,'10 a 12 repetições'],['fazendeiro',3,60,'20 a 40 segundos']]],
 ['Peito e ombro',4,[['supino_maq',3,75,'8 a 12 repetições'],['peckdeck',3,60,'12 a 15 repetições'],['desenvolvimento',3,75,'8 a 12 repetições'],['elevlateral',3,60,'12 a 15 repetições'],['facepull',2,60,'12 a 15 repetições']]],
 ['Pernas: posterior e glúteo',5,[['romeno',3,90,'8 a 12 repetições'],['flexora',3,60,'10 a 15 repetições'],['pelvica',3,90,'8 a 12 repetições'],['pantsentado',3,45,'12 a 20 repetições'],['abdominal_polia',3,45,'10 a 15 repetições']]],
 ['Braços completos',6,[['rosca_polia',3,60,'10 a 15 repetições',1],['pulley_v',3,60,'10 a 15 repetições'],['scott_maq',3,60,'10 a 12 repetições'],['triceps_maq',3,60,'10 a 12 repetições'],['rosca_inversa',2,60,'10 a 15 repetições'],['rosca_punho',3,45,'12 a 20 repetições',1],['rosca_punho_inv',3,45,'15 a 20, bem leve']]]
];
const MODELOS=[
 {nome:'Volta aos treinos, semanas 1 e 2',mx:2,info:'Segunda a sábado. Braço, peito e pernas, com 2 séries por exercício',nota:'Use cargas leves, em que ainda sobrariam 3 ou 4 repetições. No fim, caminhe rápido na esteira por 15 a 20 minutos.',fichas:VOLTA},
 {nome:'Braço, peito e pernas, semana 3 em diante',mx:9,info:'Segunda a sábado, cerca de 1 hora cada',nota:'Pare quando ainda sobrariam 2 ou 3 repetições. Quando chegar ao número mais alto em todas as séries, aumente um pouco o peso. No fim, caminhe rápido na esteira por 10 a 15 minutos.',fichas:VOLTA}
].map(m=>({...m,fichas:m.fichas.map(([nome,dia,it])=>({nome,dias:[dia],tm:{n:Math.min(3,m.mx),d:60},it:it.map(([ex,n,d,meta,bi])=>({ex,n:Math.min(n,m.mx),d,meta,bi:bi||0}))}))}));
