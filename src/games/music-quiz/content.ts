export const musicGenres = ['Pop', 'Rock', 'Sertanejo', 'Gospel', 'Temas autorais'] as const
export type MusicGenre = (typeof musicGenres)[number]

export interface MusicChallenge {
  id: string
  title: string
  artist: string
  genre: MusicGenre
  level: 'Fácil' | 'Médio' | 'Difícil'
  clue: string
  hint: string
  audioKey?: string
  originalLine?: string
}

export interface MusicProvider {
  challenges(genre?: MusicGenre): readonly MusicChallenge[]
}

type Row = [title: string, artist: string, level: MusicChallenge['level'], clue: string, hint: string]

const catalog: Record<Exclude<MusicGenre, 'Temas autorais'>, Row[]> = {
  Pop: [
    ['Thriller', 'Michael Jackson', 'Fácil', 'O clipe transformou a coreografia de monstros em um marco da MTV.', 'O título também é o nome do álbum de 1982.'],
    ['Like a Prayer', 'Madonna', 'Fácil', 'Título de álbum de 1989 que combina pop de arena com um coral gospel.', 'O título em inglês faz referência a uma oração.'],
    ['Dancing Queen', 'ABBA', 'Fácil', 'Clássico disco do quarteto sueco que também integra o musical Mamma Mia!.', 'O título descreve a rainha do baile.'],
    ['Rolling in the Deep', 'Adele', 'Médio', 'O primeiro single de 21 abre com voz e violão antes de ganhar bateria e palmas.', 'O título termina com uma palavra que significa profundo.'],
    ['Bad Romance', 'Lady Gaga', 'Médio', 'Single de The Fame Monster conhecido pelo clipe com cenário branco e figurinos arquitetônicos.', 'O título junta um adjetivo negativo e uma palavra de relacionamento.'],
    ['Firework', 'Katy Perry', 'Fácil', 'Canção de Teenage Dream que usa luzes sobre a cidade como imagem de autoconfiança.', 'O título significa fogo de artifício.'],
    ['Happy', 'Pharrell Williams', 'Fácil', 'Canção de Meu Malvado Favorito 2 que ganhou um videoclipe com 24 horas de dança.', 'O título tem apenas uma palavra e exprime alegria.'],
    ['Waka Waka (This Time for Africa)', 'Shakira', 'Fácil', 'Canção oficial da Copa do Mundo FIFA da África do Sul.', 'A artista colombiana grava com o grupo sul-africano Freshlyground.'],
    ['Shape of You', 'Ed Sheeran', 'Médio', 'Single lançado no mesmo dia que Castle on the Hill, na divulgação de ÷.', 'O título descreve a forma de outra pessoa.'],
    ['Single Ladies (Put a Ring on It)', 'Beyoncé', 'Fácil', 'O clipe em preto e branco mostra uma coreografia de três dançarinas.', 'O título faz referência a um anel.'],
    ['Toxic', 'Britney Spears', 'Fácil', 'O clipe de 2004 apresenta a artista como comissária de bordo e agente secreta.', 'O título é um adjetivo de cinco letras.'],
    ['Blinding Lights', 'The Weeknd', 'Médio', 'Hit de After Hours com sintetizadores de inspiração oitentista e clipe ambientado à noite.', 'O título fala de luzes que ofuscam.'],
    ['Can’t Get You Out of My Head', 'Kylie Minogue', 'Médio', 'Hit do álbum Fever com um gancho vocal repetitivo e um clipe de visual futurista.', 'O título descreve alguém que não sai da cabeça.'],
    ['Vogue', 'Madonna', 'Fácil', 'Single de 1990 conhecido pelo clipe em preto e branco inspirado nas pistas de dança de Nova York.', 'O título também é o nome de uma revista de moda.'],
    ['Take On Me', 'a-ha', 'Fácil', 'Hit norueguês cujo videoclipe mistura atores e desenho a lápis.', 'O título tem três palavras curtas em inglês.'],
  ],
  Rock: [
    ['Bohemian Rhapsody', 'Queen', 'Fácil', 'A faixa passa de balada ao piano para ópera e rock pesado sem refrão convencional.', 'O título nomeia uma rapsódia.'],
    ['Smells Like Teen Spirit', 'Nirvana', 'Fácil', 'O clipe da faixa de abertura de Nevermind transforma uma quadra escolar num show grunge.', 'O título menciona juventude e cheiro.'],
    ['Hotel California', 'Eagles', 'Fácil', 'A faixa-título de 1976 termina com um longo diálogo entre duas guitarras.', 'O local do título fica no estado americano que dá nome à música.'],
    ['Come Together', 'The Beatles', 'Médio', 'Faixa que abre Abbey Road, marcada pelo baixo de Paul McCartney e pela voz de John Lennon.', 'O título é um convite para se reunir.'],
    ['Under Pressure', 'Queen e David Bowie', 'Fácil', 'Colaboração de 1981 identificada logo na introdução pela linha de baixo de John Deacon.', 'O título descreve o que acontece quando alguém está sob pressão.'],
    ['Born to Run', 'Bruce Springsteen', 'Médio', 'Faixa-título do álbum de 1975 com parede de som e saxofone de Clarence Clemons.', 'O título resume alguém que nasceu para correr.'],
    ['Seven Nation Army', 'The White Stripes', 'Fácil', 'O riff de sete notas do início virou canto de torcida em estádios.', 'O título começa com um número por extenso.'],
    ['Zombie', 'The Cranberries', 'Fácil', 'Canção de protesto de 1994 escrita por Dolores O’Riordan após um atentado em Warrington.', 'O título nomeia um personagem comum em histórias de terror.'],
    ['Dream On', 'Aerosmith', 'Médio', 'Piano e um vocal que sobe de registro marcam a balada do álbum de estreia.', 'O título incentiva quem ouve a continuar sonhando.'],
    ['Where the Streets Have No Name', 'U2', 'Médio', 'Faixa de abertura de The Joshua Tree, reconhecida pela introdução de guitarra com delay.', 'O título descreve ruas sem nome.'],
    ['Light My Fire', 'The Doors', 'Médio', 'A versão do primeiro álbum abre com órgão e expande a seção instrumental no meio.', 'O título pede para acender um fogo.'],
    ['Satisfaction', 'The Rolling Stones', 'Fácil', 'Single de 1965 que começa com um riff de Keith Richards tocado com pedal fuzz.', 'O título é o que o narrador tenta encontrar.'],
    ['Tempo Perdido', 'Legião Urbana', 'Fácil', 'Faixa do álbum Dois que Renato Russo costumava apresentar ao violão em versões ao vivo.', 'O título junta uma unidade abstrata com a ideia de perda.'],
  ],
  Sertanejo: [
    ['Evidências', 'Chitãozinho & Xororó', 'Fácil', 'Gravação do álbum Cowboy do Asfalto que virou coro obrigatório de karaokê no Brasil.', 'O título é sinônimo de indícios.'],
    ['Fio de Cabelo', 'Chitãozinho & Xororó', 'Fácil', 'Um pequeno vestígio deixado por alguém traz a lembrança de um amor na gravação da dupla.', 'O vestígio é um único fio.'],
    ['É o Amor', 'Zezé Di Camargo & Luciano', 'Fácil', 'Canção do álbum de estreia da dupla cuja divulgação é retratada no filme Dois Filhos de Francisco.', 'O título completa a frase que anuncia um sentimento.'],
    ['Pense em Mim', 'Leandro & Leonardo', 'Fácil', 'Hit romântico de 1990 da dupla de irmãos cuja mensagem é um pedido para ser lembrado.', 'O título está no imperativo.'],
    ['Entre Tapas e Beijos', 'Leandro & Leonardo', 'Fácil', 'A gravação da dupla inspirou o nome de um seriado de comédia da televisão brasileira.', 'O título une duas reações opostas.'],
    ['Choram as Rosas', 'Bruno & Marrone', 'Médio', 'A dupla gravou em português uma versão de uma música associada a Cristian Castro.', 'Flores e tristeza aparecem no título.'],
    ['Dormi na Praça', 'Bruno & Marrone', 'Fácil', 'O narrador da música explica a um guarda por que passou a noite ao ar livre.', 'O título indica exatamente onde ele passou a noite.'],
    ['Sinônimos', 'Chitãozinho & Xororó com Zé Ramalho', 'Médio', 'A participação de Zé Ramalho marca esta gravação sobre interpretar o amor.', 'O título é o termo para palavras de sentido semelhante.'],
    ['Menino da Porteira', 'Sérgio Reis', 'Médio', 'Na narrativa, um boiadeiro atravessa a mesma porteira em várias viagens e lembra da criança que o recebia.', 'A criança e a passagem aparecem no título.'],
    ['Boate Azul', 'Joaquim & Manuel', 'Médio', 'Moda sobre desilusão amorosa que ganhou várias gravações desde a versão da dupla.', 'O nome do local inclui uma cor.'],
    ['Flor e o Beija-Flor', 'Henrique & Juliano e Marília Mendonça', 'Fácil', 'A letra compara um romance breve ao encontro entre uma planta e um pássaro pequeno.', 'O título reúne os dois personagens.'],
    ['Infiel', 'Marília Mendonça', 'Fácil', 'Uma das faixas mais lembradas do primeiro projeto ao vivo da cantora, com o fim de uma relação após uma traição.', 'O título é um adjetivo que descreve quem traiu.'],
    ['Propaganda', 'Jorge & Mateus', 'Médio', 'Hit de Terra Sem CEP em que o narrador brinca que elogiar demais o par pode atrair concorrência.', 'O título tem a ver com publicidade.'],
  ],
  Gospel: [
    ['Faz um Milagre em Mim', 'Regis Danese', 'Fácil', 'A composição começa evocando Zaqueu, personagem que sobe para enxergar Jesus.', 'O título contém um pedido de milagre.'],
    ['Raridade', 'Anderson Freire', 'Fácil', 'Canção que usa a imagem de uma pedra preciosa para falar de valor pessoal.', 'O título é uma palavra sinônima de algo incomum.'],
    ['Sabor de Mel', 'Damares', 'Fácil', 'Uma das canções de Apocalipse, álbum de Damares, sobre a celebração de uma vitória após a dificuldade.', 'O título descreve algo de gosto doce.'],
    ['Advogado Fiel', 'Bruna Karla', 'Fácil', 'Faixa-título do álbum de Bruna Karla que usa a imagem de uma defesa diante do juiz.', 'O título nomeia a profissão de quem defende no tribunal.'],
    ['Deus Cuida de Mim', 'Kleber Lucas', 'Fácil', 'Canção e nome de um álbum de Kleber Lucas com a ideia central de proteção divina.', 'O título está na primeira pessoa.'],
    ['Aos Olhos do Pai', 'Diante do Trono', 'Médio', 'Gravação conhecida da série Crianças Diante do Trono que fala de identidade, beleza e afeto.', 'O título sugere um olhar paterno.'],
    ['Aclame ao Senhor', 'Diante do Trono', 'Médio', 'Versão em português de Shout to the Lord gravada no primeiro álbum do ministério.', 'O verbo do início do título é sinônimo de louvar.'],
    ['Ninguém Explica Deus', 'Preto no Branco com Gabriela Rocha', 'Fácil', 'Parceria que aborda a dificuldade de traduzir a experiência de fé em palavras.', 'O título afirma que há algo que ninguém consegue explicar.'],
    ['Lugar Secreto', 'Gabriela Rocha', 'Fácil', 'Canção que imagina um espaço reservado de oração e proximidade com Deus.', 'O título descreve esse espaço.'],
    ['Deserto', 'Maria Marçal', 'Fácil', 'A gravação de Maria Marçal fala sobre perseverança usando a imagem de uma paisagem árida.', 'O título é o nome desse tipo de paisagem.'],
    ['Me Atraiu', 'Gabriela Rocha', 'Médio', 'A música desenvolve a ideia de querer permanecer perto de uma presença divina.', 'O título apresenta um verbo de atração na primeira pessoa.'],
    ['Uma Nova História', 'Fernandinho', 'Médio', 'Faixa-título do álbum ao vivo do cantor que associa recomeço a uma narrativa diferente.', 'O título tem três palavras e foi usado para nomear o álbum.'],
    ['Perto Quero Estar', 'Toque no Altar', 'Médio', 'Canção que expressa a vontade de permanecer junto ao altar, mesmo sem ter muito a oferecer.', 'O título está organizado como uma inversão da ordem usual da frase.'],
  ],
}

const known = Object.entries(catalog).flatMap(([genre, rows]) => rows.map(([title, artist, level, clue, hint], index) => ({
  id: genre.toLowerCase() + '-' + (index + 1),
  title,
  artist,
  genre: genre as MusicGenre,
  level,
  clue,
  hint,
})))

const originals: MusicChallenge[] = [
  { id: 'autorais-1', title: 'Foguete de Papel', artist: 'Trilha original do CAOS', genre: 'Temas autorais', level: 'Fácil', clue: 'Ouça a melodia que sobe em pequenos saltos e encontre o título que combina com a pista.', hint: 'O título junta um veículo espacial e material de dobradura.', audioKey: 'foguete', originalLine: 'Dobrei a folha no silêncio, fiz um plano para o céu.' },
  { id: 'autorais-2', title: 'Chuva na Varanda', artist: 'Trilha original do CAOS', genre: 'Temas autorais', level: 'Fácil', clue: 'Ouça as notas curtas e repetidas como pingos no mesmo lugar. Qual título descreve a cena?', hint: 'O título menciona um espaço aberto da casa.', audioKey: 'chuva', originalLine: 'Na janela, cada gota marca o tempo devagar.' },
  { id: 'autorais-3', title: 'Farol de Bicicleta', artist: 'Trilha original do CAOS', genre: 'Temas autorais', level: 'Médio', clue: 'Um ritmo regular acompanha uma pequena luz em movimento por uma rua vazia.', hint: 'O título menciona um veículo com pedais.', audioKey: 'farol', originalLine: 'O guidão risca a noite e eu levo o meu sol no bolso.' },
  { id: 'autorais-4', title: 'Quarto de Areia', artist: 'Trilha original do CAOS', genre: 'Temas autorais', level: 'Médio', clue: 'O tom começa acolhedor, mas as notas se desfazem como uma construção feita à beira-mar.', hint: 'Misture um cômodo da casa com o que cobre a praia.', audioKey: 'areia', originalLine: 'Construí onde a maré podia apagar as paredes.' },
  { id: 'autorais-5', title: 'Feira às Seis', artist: 'Trilha original do CAOS', genre: 'Temas autorais', level: 'Médio', clue: 'Uma frase musical barulhenta imita bancas abrindo cedo na rua.', hint: 'O título dá a hora de abertura.', audioKey: 'feira', originalLine: 'A balança acorda junto com o sino do primeiro ônibus.' },
  { id: 'autorais-6', title: 'Último Bonde', artist: 'Trilha original do CAOS', genre: 'Temas autorais', level: 'Fácil', clue: 'O motivo termina cada frase com um aviso curto de que é hora de embarcar.', hint: 'O título fala da última viagem de um veículo que anda sobre trilhos.', audioKey: 'bonde', originalLine: 'Duas campainhas e a cidade vira um risco no vidro.' },
]

const all = [...known, ...originals]

export const localMusicProvider: MusicProvider = {
  challenges(genre) {
    return genre ? all.filter((challenge) => challenge.genre === genre) : all
  },
}
