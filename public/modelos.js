// Treinos prontos. Cada exercício: [id, séries, intervalo em segundos, meta, junto com o próximo].
// Só máquinas, polias e apoio: sem barra nas costas, sem levantar peso do chão e sem flexão da coluna com carga.
const VOLTA=[
 ['Peito e tríceps',1,[['supino_maq',3,90,'10 a 15 repetições'],['inclinado_maq',3,90,'10 a 15 repetições'],['peckdeck',2,75,'12 a 15 repetições'],['pulley_corda',3,75,'10 a 15 repetições'],['triceps_maq',2,75,'10 a 15 repetições']]],
 ['Pernas: parte da frente',2,[['legpress_horizontal',3,90,'10 a 15, sem descolar o quadril'],['extensora',3,75,'10 a 15 repetições'],['adutora',2,75,'12 a 15 repetições'],['pantsentado',3,60,'12 a 20 repetições']]],
 ['Caminhada e centro do corpo',3,[['birddog',3,45,'6 a 8 de cada lado, devagar'],['inseto',3,45,'6 a 8 de cada lado, devagar'],['prancha',3,60,'10 a 30 segundos'],['ponte',3,60,'10 a 15 repetições']]],
 ['Costas, bíceps e antebraço',4,[['puxada_neutra',3,90,'10 a 15 repetições'],['remada_maq',3,90,'10 a 15, peito no apoio'],['scott_maq',3,75,'10 a 15 repetições'],['rosca_inversa_polia',2,75,'10 a 15 repetições'],['rosca_punho',2,60,'12 a 20, sentado']]],
 ['Pernas: posterior e glúteo',5,[['flexora_sentada',3,75,'10 a 15 repetições'],['abdutora',3,75,'12 a 15 repetições'],['pelvica_livre',3,75,'10 a 15, sem peso'],['pantsentado',2,60,'12 a 20 repetições']]],
 ['Braços e peito leve',6,[['crossover',2,75,'12 a 15 repetições'],['rosca_polia',3,75,'10 a 15 repetições'],['pulley_v',3,75,'10 a 15 repetições'],['scott_maq',2,75,'10 a 15 repetições'],['rosca_punho',3,60,'12 a 20, sentado'],['rosca_punho_inv',2,60,'15 a 20, bem leve, sentado']]]
];
const CUIDADO='Nada deve doer nas costas: se doer, pare o exercício. Se você já teve problema de coluna, mostre este treino ao médico ou fisioterapeuta antes de começar.';
const MODELOS=[
 {nome:'Volta leve, semanas 1 a 4',mx:2,info:'Segunda a sábado, em máquinas e com pouca carga na coluna. Até 2 séries por exercício',nota:'Use cargas em que ainda sobrariam 4 repetições e solte o ar na hora da força. No fim, caminhe 10 minutos em um ritmo que dê para conversar; na quarta, de 15 a 20. '+CUIDADO,fichas:VOLTA},
 {nome:'Braço, peito e pernas, semana 5 em diante',mx:9,info:'Segunda a sábado, em máquinas e com pouca carga na coluna',nota:'Só passe para este se as 4 primeiras semanas foram sem dor. Pare quando ainda sobrariam 3 repetições. Caminhe de 15 a 20 minutos no fim; na quarta, 30. '+CUIDADO,fichas:VOLTA}
].map(m=>({...m,fichas:m.fichas.map(([nome,dia,it])=>({nome,dias:[dia],tm:{n:Math.min(3,m.mx),d:75},it:it.map(([ex,n,d,meta,bi])=>({ex,n:Math.min(n,m.mx),d,meta,bi:bi||0}))}))}));
