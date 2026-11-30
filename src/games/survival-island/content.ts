export interface IslandEffects {
  health?: number
  energy?: number
  food?: number
  water?: number
  wood?: number
  exploration?: number
  shelter?: number
  trade?: number
}

type EventKind = 'clima' | 'recursos' | 'exploração' | 'acampamento'

type EventSpec = [name: string, detail: string, kind: EventKind, effect: IslandEffects]

const events: EventSpec[] = [
  ['Maré alta', 'A água invade as trilhas baixas e deixa a coleta mais cansativa.', 'clima', { energy: -1, water: 1, exploration: -1 }],
  ['Maré baixa', 'O recuo da água libera poças de marisco e um atalho pelas pedras.', 'clima', { food: 2, exploration: 1 }],
  ['Neblina pesada', 'A bruma esconde os marcos da trilha, mas deixa o ar fresco.', 'clima', { exploration: -1, energy: 1 }],
  ['Onda de calor', 'O calor castiga quem sai do acampamento e seca parte das fontes.', 'clima', { health: -1, energy: -1, water: -1 }],
  ['Chuva passageira', 'Uma pancada rápida enche os recipientes sem bloquear o caminho.', 'clima', { water: 2 }],
  ['Chuva de madrugada', 'A água acumulada rende mais na coleta e o terreno amanhece liso.', 'clima', { water: 3, exploration: -1 }],
  ['Temporal', 'O vento força a equipe a gastar energia e fragiliza a cobertura.', 'clima', { energy: -2, shelter: -1, water: 2 }],
  ['Rajada no costão', 'O vento joga galhos na praia, mas dificulta andar pela costa.', 'clima', { wood: 2, exploration: -2 }],
  ['Noite fria', 'O frio exige proteção extra durante o descanso.', 'clima', { health: -2 }],
  ['Nuvens baixas', 'A luz difusa deixa o dia mais fresco, mas encurta o tempo de trilha.', 'clima', { energy: 2, exploration: -1 }],
  ['Céu aberto', 'Com os pontos de referência visíveis, o grupo consegue avançar mais.', 'clima', { exploration: 2 }],
  ['Calor abafado', 'O ar úmido é pesado e a fome bate mais cedo.', 'clima', { energy: -2, food: -1 }],
  ['Brisa costeira', 'O vento seco ajuda a arejar a cobertura e refresca os exploradores.', 'clima', { shelter: 1, energy: 1 }],
  ['Vento sul', 'A ressaca traz galhos, mas esconde as áreas mais produtivas da praia.', 'clima', { wood: 1, food: -1 }],
  ['Nevoeiro aberto', 'Uma janela breve revela uma formação de pedra assinalada no mapa.', 'clima', { exploration: 1, water: 1 }],
  ['Garça na lagoa', 'O bando indica um ponto calmo com água abundante.', 'recursos', { water: 2 }],
  ['Figueira carregada', 'Frutas maduras perto da praia aceleram a coleta de mantimentos.', 'recursos', { food: 3 }],
  ['Galhos de ontem', 'A ventania deixou madeira seca, pronta para levar.', 'recursos', { wood: 3 }],
  ['Nascente lenta', 'A água disponível mal cobre o fundo dos cantis.', 'recursos', { water: -2 }],
  ['Bagas fora de época', 'Os arbustos conhecidos estão vazios. A coleta rende menos.', 'recursos', { food: -2 }],
  ['Banco de areia', 'Peixes presos em uma área rasa facilitam a coleta de comida.', 'recursos', { food: 2, water: -1 }],
  ['Depósito na praia', 'Tábuas e recipientes vazios chegam juntos na maré.', 'recursos', { wood: 2, water: 1 }],
  ['Cana alta', 'O bambuzal entrega varetas e libera uma passagem entre rochas.', 'recursos', { wood: 1, exploration: 2 }],
  ['Poço turvo', 'A coleta demora mais enquanto o grupo procura outra fonte.', 'recursos', { water: -1, energy: -1 }],
  ['Boa pescaria', 'Os cardumes se aproximam da margem e há sobras para negociar.', 'recursos', { food: 2, trade: 1 }],
  ['Sementes no chão', 'A coleta encontra poucos frutos, mas vários gravetos secos.', 'recursos', { food: -1, wood: 1 }],
  ['Duas nascentes', 'Duas fontes ficam acessíveis no mesmo percurso.', 'recursos', { water: 3, energy: 1 }],
  ['Tronco encharcado', 'A madeira úmida pesa e toma espaço sem ajudar o acampamento.', 'recursos', { wood: -2, energy: -1 }],
  ['Lagoa recuada', 'Com a beira seca, fica mais fácil chegar ao bosque.', 'recursos', { water: -1, wood: 2, exploration: 1 }],
  ['Palmeira derrubada', 'O topo caiu perto da trilha. Há frutos e folhas grandes para usar.', 'recursos', { food: 2, wood: 1 }],
  ['Barreira de pedra', 'Uma fileira de rochas protege o trecho mais vulnerável da barraca.', 'acampamento', { shelter: 2 }],
  ['Estaca frouxa', 'A lona começa a ceder onde a areia está mais macia.', 'acampamento', { shelter: -1 }],
  ['Turno descansado', 'A divisão da vigília deixa todo mundo com mais energia.', 'acampamento', { energy: 2 }],
  ['Turno atrasado', 'Uma troca de vigília mal combinada corta parte da noite de sono.', 'acampamento', { energy: -1 }],
  ['Reserva repartida', 'O estoque antigo rende uma refeição e facilita a negociação.', 'acampamento', { health: 1, trade: 1 }],
  ['Pano de vela', 'Um pedaço de vela reforça o teto contra os próximos ventos.', 'acampamento', { shelter: 2, wood: -1 }],
  ['Abrigo inundado', 'A água enfraquece a estrutura e encharca os estrados.', 'acampamento', { shelter: -2, health: -1 }],
  ['Linha de trocas', 'Um ponto central para as entregas melhora as propostas de recursos.', 'acampamento', { trade: 2 }],
  ['Mercado disperso', 'A mudança de acampamento ocupa quem estava disponível para negociar.', 'acampamento', { trade: -1, shelter: 1 }],
  ['Goteira no teto', 'Uma área do abrigo fica inutilizável durante a madrugada.', 'acampamento', { shelter: -1, energy: -1 }],
  ['Pausa na sombra', 'O novo lugar de descanso favorece a recuperação do grupo.', 'acampamento', { health: 1, energy: 1 }],
  ['Acordo de tarefas', 'Quem fica no acampamento cobre melhor a coleta de madeira.', 'acampamento', { wood: 1, trade: 1 }],
  ['Estoque exposto', 'Alguém deixou a caixa de mantimentos na areia úmida.', 'acampamento', { food: -1, health: -1 }],
  ['Rede de descanso', 'Uma nova área para dormir alivia quem voltou da expedição.', 'acampamento', { energy: 2, health: 1 }],
  ['Mudança de terreno', 'A nova base protege melhor contra o vento, mas fica longe das fontes.', 'acampamento', { shelter: 2, water: -2 }],
  ['Pegadas na areia', 'Um rastro firme indica um caminho curto para a encosta.', 'exploração', { exploration: 2 }],
  ['Fenda nas pedras', 'Há um desvio longo e cansativo onde antes se podia atravessar.', 'exploração', { exploration: -2, energy: -1 }],
  ['Circuito de raízes', 'Raízes expostas dão apoio para subir rápido até o mirante.', 'exploração', { exploration: 2, wood: -1 }],
  ['Túnel seco', 'Uma galeria de pedra permite contornar o desfiladeiro.', 'exploração', { exploration: 3, water: -1 }],
  ['Ponte caída', 'A passarela cedeu. Os caminhos alternativos gastam energia.', 'exploração', { exploration: -2, energy: -2 }],
  ['Eco do vale', 'A abertura na mata permite traçar um caminho mais direto.', 'exploração', { exploration: 1, energy: 1 }],
  ['Riacho por dentro', 'Seguir a água revela um atalho e amplia a coleta da expedição.', 'exploração', { water: 2, exploration: 2 }],
  ['Costão traiçoeiro', 'Pedras soltas complicam a caminhada e desgastam a equipe.', 'exploração', { health: -1, exploration: -1 }],
  ['Janela no dossel', 'Uma clareira revela o relevo da ilha.', 'exploração', { exploration: 3 }],
  ['Marcação antiga', 'Setas pintadas em pedras apontam para uma área ainda inexplorada.', 'exploração', { exploration: 2, trade: 1 }],
  ['Rede na trilha', 'Cordas antigas bloqueiam a passagem, mas rendem material.', 'exploração', { wood: 1, exploration: -1 }],
  ['Duna móvel', 'A faixa de areia cobre a sinalização e dificulta a subida.', 'exploração', { exploration: -2, energy: -1 }],
  ['Rocha brilhante', 'O brilho visível de longe funciona como novo ponto de referência.', 'exploração', { exploration: 1 }],
  ['Esporão de pedra', 'A formação rochosa oferece um ponto alto e protegido.', 'exploração', { exploration: 2, shelter: 1 }],
  ['Caminho enovelado', 'A vegetação tomou o caminho mais curto, mas há comida nas margens.', 'exploração', { exploration: -1, food: 2 }],
  ['Sereno forte', 'O sereno aumenta a coleta de água e atrapalha acender o fogo.', 'clima', { water: 2, wood: -1 }],
  ['Ressaca de leste', 'O mar bate no acesso principal e leva as estacas na areia.', 'clima', { shelter: -2, exploration: -1 }],
  ['Noite morna', 'O descanso ao ar livre ajuda a recuperar forças.', 'clima', { energy: 2, health: 1 }],
  ['Umidade baixa', 'A lenha seca rápido enquanto os recipientes ficam quase vazios.', 'clima', { wood: 2, water: -2 }],
  ['Chuva com vento', 'Chove bastante, mas o abrigo perde parte da proteção.', 'clima', { water: 2, shelter: -2 }],
  ['Trovoada distante', 'A equipe encurta o percurso na encosta por precaução.', 'clima', { exploration: -1, food: 1 }],
  ['Névoa no estuário', 'O interior fica acessível enquanto a costa some na bruma.', 'clima', { wood: 2, exploration: -1 }],
  ['Frente fria', 'A temperatura cai e as trocas migram para dentro do abrigo.', 'clima', { health: -2, trade: 1 }],
  ['Fim da ventania', 'O vento deixa madeira espalhada e o caminho acima aberto.', 'clima', { wood: 2, exploration: 2 }],
  ['Areia no ar', 'A mobilidade cai e é preciso ajustar a cobertura com frequência.', 'clima', { energy: -1, shelter: -1, exploration: -1 }],
  ['Frutas depois da chuva', 'Frutos caídos enchem as cestas junto à trilha.', 'recursos', { food: 3, exploration: 1 }],
  ['Laguna protegida', 'Uma parte da margem aguenta a subida da maré e preserva a fonte.', 'recursos', { water: 2, shelter: 1 }],
  ['Lenha alta', 'Os melhores galhos estão longe. O esforço extra consome energia.', 'recursos', { wood: 2, energy: -2 }],
  ['Costas férteis', 'A enseada rende comida, água e uma boa folga para negociações.', 'recursos', { food: 1, water: 1, trade: 1 }],
  ['Galhos levados', 'O vento dispersa os galhos debaixo do abrigo.', 'recursos', { wood: -2, shelter: -1 }],
  ['Baía agitada', 'O acesso à pesca piora e a corrente deixa madeira nas pedras.', 'recursos', { food: -2, wood: 2 }],
  ['Folhas largas', 'As folhas colhidas seguram o sereno e vedam frestas no teto.', 'recursos', { shelter: 1, water: 2 }],
  ['Cesto rachado', 'A coleta chega ao acampamento com menos mantimentos.', 'recursos', { food: -2, trade: -1 }],
  ['Afluente escondido', 'Uma fonte discreta abastece quem leva os cantis.', 'recursos', { water: 3, exploration: 1 }],
  ['Clareira úmida', 'A mata oferece bastante água e pouca madeira aproveitável.', 'recursos', { water: 3, wood: -1 }],
  ['Vale protegido', 'O novo ponto de apoio reduz o desgaste das caminhadas.', 'exploração', { energy: 1, exploration: 2 }],
  ['Brejo na passagem', 'O caminho pede um desvio demorado com paradas para descanso.', 'exploração', { exploration: -2, water: 1 }],
  ['Atalho de pedras', 'Uma sequência de lajes oferece uma rota direta até o interior.', 'exploração', { exploration: 3, food: -1 }],
  ['Sombra do penhasco', 'A trilha é fresca, mas fica escura cedo.', 'exploração', { energy: 2, exploration: -1 }],
  ['Mapa na caixa', 'As marcações encontradas num baú resolvem uma dúvida sobre a trilha.', 'exploração', { exploration: 3, trade: 1 }],
  ['Rochas soltas', 'Parte da rota desaba. Um caminho estável ainda permite passagem.', 'exploração', { exploration: -1, health: -2 }],
  ['Trilha em espiral', 'A subida longa cobra energia e permite localizar novas áreas.', 'exploração', { energy: -2, exploration: 2 }],
  ['Pedra oca', 'A cavidade guarda um caminho curto e um bom local de abrigo.', 'exploração', { exploration: 2, shelter: 2 }],
  ['Desvio sombreado', 'Um percurso alternativo mantém o grupo fresco e abastecido.', 'exploração', { energy: 1, water: 1, exploration: 1 }],
  ['Chão de conchas', 'A queda de ritmo dá tempo de recolher comida antes da subida.', 'exploração', { food: 2, exploration: -1 }],
  ['Rede comunitária', 'Organizar os estoques rende trocas e protege parte da cobertura.', 'acampamento', { trade: 2, shelter: 1 }],
  ['Fruta compartilhada', 'Uma refeição entre vizinhos melhora a recuperação no descanso.', 'acampamento', { food: 1, health: 2 }],
  ['Tábuas empilhadas', 'As sobras da construção facilitam o reforço do acampamento.', 'acampamento', { shelter: 2, wood: 1 }],
  ['Cantos da barraca', 'Uma ponta do tecido rasgou. O reparo atrasa a conversa da tarde.', 'acampamento', { shelter: -1, trade: -1 }],
  ['Vigília silenciosa', 'A faixa mais protegida deixa todos dormirem uma hora a mais.', 'acampamento', { energy: 3, health: 1 }],
  ['Cantil comum', 'Um reservatório extra ajuda quem voltou da trilha com sede.', 'acampamento', { water: 2, health: 1 }],
  ['Fila para reparos', 'O trabalho na cobertura eleva a proteção e ocupa os parceiros.', 'acampamento', { shelter: 2, trade: -2 }],
  ['Gente na fogueira', 'Todo mundo se encontra ao anoitecer para conversar e negociar.', 'acampamento', { trade: 2, energy: -1 }],
  ['Tenda improvisada', 'Uma cobertura temporária ajuda a equipe a recuperar forças.', 'acampamento', { shelter: 1, health: 1, energy: 1 }],
  ['Escoras bem postas', 'A estrutura fica mais firme e sobra material para a próxima coleta.', 'acampamento', { shelter: 3, wood: 1 }],
  ['Calha de bambu', 'O grupo desvia a água de uma rocha para o estoque do acampamento.', 'recursos', { water: 2, wood: -1 }],
  ['Ponte de raízes', 'Uma árvore caída liga duas trilhas que antes exigiam uma volta longa.', 'exploração', { exploration: 2, energy: -1 }],
  ['Abrigo de folhas largas', 'Folhas frescas reforçam o telhado antes da chuva.', 'acampamento', { shelter: 1, wood: 1 }],
  ['Neblina ao amanhecer', 'Quem saiu cedo voltou cansado, mas trouxe alimento da beira do mangue.', 'clima', { exploration: -1, energy: -1, food: 2 }],
]

export const islandEvents = events.map(([name, detail, kind, effect], index) => ({
  id: 'island-' + (index + 1),
  name,
  detail,
  kind,
  effect,
}))

export const resources = ['food', 'water', 'wood'] as const
export type Resource = (typeof resources)[number]

export const resourceNames: Record<Resource, string> = {
  food: 'Comida',
  water: 'Água',
  wood: 'Madeira',
}

export const inventoryItems = [
  'Cantil',
  'Corda',
  'Mapa',
  'Rede',
  'Kit de primeiros socorros',
  'Sinalizador',
] as const
export type InventoryItem = (typeof inventoryItems)[number]

export const objectives = [
  { id: 'cartografo', label: 'Cartógrafo', detail: 'Explore a ilha pelo menos duas vezes.' },
  { id: 'estoquista', label: 'Estoquista', detail: 'Termine com 3 unidades de comida ou água.' },
  { id: 'parceiro', label: 'Parceiro de confiança', detail: 'Forme uma aliança e conclua uma troca.' },
  { id: 'abrigo', label: 'Responsável pelo abrigo', detail: 'Participe de dois reforços da base.' },
  { id: 'coletor', label: 'Colecionador', detail: 'Encontre pelo menos dois itens diferentes.' },
  { id: 'pronto', label: 'Pronto para o resgate', detail: 'Termine com 8 de vida e 5 de energia.' },
] as const
export type Objective = (typeof objectives)[number]
