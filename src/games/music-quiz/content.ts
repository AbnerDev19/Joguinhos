export const musicGenres = ['Pop', 'Rock', 'Sertanejo', 'Gospel', 'MPB', 'Samba e pagode', 'Forró', 'Funk e rap', 'Temas autorais'] as const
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
    ['Billie Jean', 'Michael Jackson', 'Fácil', 'No clipe, os ladrilhos da calçada se iluminam por onde o cantor passa.', 'O título é o nome de uma mulher.'],
    ['Oops!... I Did It Again', 'Britney Spears', 'Fácil', 'A cantora usa um macacão vermelho num clipe ambientado em Marte.', 'O título começa com uma interjeição.'],
    ['Flowers', 'Miley Cyrus', 'Fácil', 'Hit de Endless Summer Vacation em que a cantora redescobre o prazer de fazer as coisas por conta própria.', 'Pense num presente que pode vir em buquê.'],
    ['Uptown Funk', 'Mark Ronson com Bruno Mars', 'Fácil', 'Trajes coloridos, dança de rua e metais acompanham essa parceria de 2014.', 'O gênero do groove aparece no título.'],
    ['Poker Face', 'Lady Gaga', 'Fácil', 'O título desse single de The Fame usa um jogo de cartas como metáfora para esconder as emoções.', 'A expressão descreve um rosto difícil de ler.'],
    ['Chandelier', 'Sia', 'Médio', 'Maddie Ziegler dança com uma peruca loira dentro de um apartamento no clipe.', 'O título se refere a uma peça pendurada no teto.'],
    ['Show das Poderosas', 'Anitta', 'Fácil', 'Foi um dos primeiros grandes hits nacionais da cantora, com uma coreografia que virou marca do clipe.', 'O título anuncia uma apresentação comandada por mulheres.'],
    ['Cheguei', 'Ludmilla', 'Fácil', 'No clipe, a cantora entra em uma escola e a coreografia toma conta do corredor.', 'O título anuncia que a pessoa acabou de chegar.'],
    ['Quando a Chuva Passar', 'Ivete Sangalo', 'Médio', 'Balada da cantora baiana que também ganhou uma gravação na voz de Paula Fernandes.', 'Pense no que vem depois de um temporal.'],
    ['Anna Júlia', 'Los Hermanos', 'Fácil', 'O primeiro álbum da banda carioca ficou conhecido pelo refrão que chama uma mulher pelo nome.', 'São dois nomes próprios no título.'],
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
    ['We Will Rock You', 'Queen', 'Fácil', 'Duas batidas de pé e uma palma anunciam a música antes de a guitarra surgir perto do fim.', 'O título promete agitar quem ouve.'],
    ['Sweet Child o’ Mine', 'Guns N’ Roses', 'Médio', 'O riff de Slash abre uma das baladas mais conhecidas de Appetite for Destruction.', 'O título em inglês começa com um adjetivo associado a doçura.'],
    ['Livin’ on a Prayer', 'Bon Jovi', 'Fácil', 'Tommy e Gina são os personagens dessa história de um casal que luta para pagar as contas.', 'O título diz que eles vivem na base de uma oração.'],
    ['Que País É Este', 'Legião Urbana', 'Fácil', 'A faixa que abre o terceiro álbum da banda passa por vários lugares do Brasil e usa uma pergunta para criticar o país.', 'O título é uma pergunta sobre identidade nacional.'],
    ['Pro Dia Nascer Feliz', 'Barão Vermelho', 'Fácil', 'A banda de Cazuza tocou essa faixa no primeiro Rock in Rio, em uma apresentação que ficou marcada pela celebração da democracia.', 'O título imagina um amanhecer alegre.'],
    ['O Segundo Sol', 'Cássia Eller', 'Fácil', 'Uma composição de Nando Reis conhecida na interpretação rouca de Cássia Eller.', 'A imagem central é a chegada de outro astro igual ao nosso.'],
    ['Admirável Chip Novo', 'Pitty', 'Médio', 'Faixa-título do primeiro álbum da cantora que compara a rotina a ordens executadas por uma máquina.', 'O nome faz um trocadilho com o título de um livro de Aldous Huxley.'],
    ['Vou Deixar', 'Skank', 'Fácil', 'Single de Cosmotron que retoma o pop-rock solar da banda mineira.', 'O título é uma decisão expressa no futuro.'],
    ['Só os Loucos Sabem', 'Charlie Brown Jr.', 'Fácil', 'Canção de Camisa 10 Joga Bola Até na Chuva, lembrada pelo refrão melódico na voz de Chorão.', 'O título dá a um grupo específico o privilégio de saber.'],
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
    ['Ai Se Eu Te Pego', 'Michel Teló', 'Fácil', 'Hit com passos de dança repetidos por jogadores de futebol nas comemorações de gol.', 'O título começa com uma exclamação.'],
    ['Chora, Me Liga', 'João Bosco & Vinícius', 'Fácil', 'Um dos hits nacionais do sertanejo universitário, com um narrador que pede notícias de quem sumiu.', 'O título tem dois pedidos separados por vírgula.'],
    ['Camaro Amarelo', 'Munhoz & Mariano', 'Fácil', 'A dupla ficou conhecida pela dança dessa música sobre um carro chamativo.', 'O título inclui uma cor e um modelo de carro.'],
    ['Balada', 'Gusttavo Lima', 'Fácil', 'Um dos primeiros sucessos internacionais do cantor, reconhecido pelo refrão que imita uma sequência de sons.', 'O título pode significar uma festa à noite.'],
    ['Notificação Preferida', 'Zé Neto & Cristiano', 'Fácil', 'Um celular e a espera pela mensagem de quem foi embora dão a pista para esse sucesso da dupla.', 'O título descreve o alerta favorito no celular.'],
    ['Todo Mundo Vai Sofrer', 'Marília Mendonça', 'Fácil', 'No projeto Todos os Cantos, a cantora descreve um desencontro em cadeia, com cada pessoa gostando de outra.', 'O título prevê que ninguém escapa da sofrência.'],
    ['Medo Bobo', 'Maiara & Maraisa', 'Fácil', 'A música das irmãs gêmeas fala de duas pessoas tentando entender se a paixão é recíproca.', 'O título junta um receio a um adjetivo que diminui sua importância.'],
    ['Liberdade Provisória', 'Henrique & Juliano', 'Médio', 'O narrador termina a relação, mas descobre que ainda está emocionalmente preso a quem deixou.', 'O título toma emprestada uma expressão da Justiça.'],
    ['A Hora É Agora', 'Jorge & Mateus', 'Médio', 'A faixa deu nome a um projeto ao vivo da dupla gravado em Jurerê Internacional.', 'O título insiste em aproveitar o momento presente.'],
    ['Na Hora de Amar', 'Gusttavo Lima', 'Médio', 'Regravação que aproximou o repertório do cantor de um sucesso romântico associado a Cleiton & Camargo.', 'O título fala do momento em que o sentimento entra em cena.'],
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
    ['Ousado Amor', 'Isaias Saad', 'Fácil', 'Versão em português de Reckless Love, com a imagem de um pastor que vai atrás da ovelha perdida.', 'O título une coragem e um sentimento.'],
    ['A Casa É Sua', 'Casa Worship', 'Fácil', 'O grupo usa a imagem de abrir a porta e preparar espaço para receber uma presença.', 'O título oferece um lugar ao visitante.'],
    ['Todavia Me Alegrarei', 'Samuel Messias', 'Fácil', 'Canção inspirada na passagem de Habacuque sobre manter a alegria mesmo quando a colheita falha.', 'O título começa com uma palavra que significa apesar disso.'],
    ['Jó', 'Midian Lima', 'Fácil', 'Conta a história de um personagem bíblico que mantém a fé depois de perder quase tudo.', 'O título é um nome de duas letras.'],
    ['Caminho no Deserto', 'Soraya Moraes', 'Fácil', 'Versão em português de Way Maker, conhecida pelas imagens de passagem e luz em lugares difíceis.', 'O título junta uma rota a uma paisagem árida.'],
    ['Porque Ele Vive', 'Harpa Cristã', 'Fácil', 'Hino baseado em Because He Lives, cujo tema é encarar o futuro com esperança.', 'O título começa indicando a causa dessa esperança.'],
    ['Faz Chover', 'Fernandinho', 'Médio', 'Canção que remete à pequena nuvem que Elias vê depois de orar em meio à seca.', 'O título pede que a água comece a cair do céu.'],
    ['Ressuscita-me', 'Aline Barros', 'Médio', 'A música usa a história de Lázaro como imagem de recomeço.', 'O título faz um pedido para voltar à vida.'],
  ],
  MPB: [
    ['Garota de Ipanema', 'Tom Jobim e Vinicius de Moraes', 'Fácil', 'Uma caminhada pela zona sul do Rio inspirou este clássico internacional da bossa nova.', 'O título cita um bairro carioca.'],
    ['Águas de Março', 'Elis Regina e Tom Jobim', 'Fácil', 'Na gravação em dueto, os dois cantores alternam imagens do cotidiano e terminam com risadas.', 'O título junta um elemento da natureza e um mês.'],
    ['Como Nossos Pais', 'Elis Regina', 'Fácil', 'Composição de Belchior cuja interpretação em Falso Brilhante coloca gerações em confronto.', 'O título sugere uma semelhança com a geração anterior.'],
    ['Aquarela', 'Toquinho', 'Fácil', 'Uma folha em branco vira cenário de uma viagem imaginária.', 'O título dá nome a uma técnica de pintura com água.'],
    ['O Leãozinho', 'Caetano Veloso', 'Fácil', 'Faixa de Bicho que retrata ternura com a imagem de um felino ao sol.', 'O nome do animal aparece no diminutivo.'],
    ['Sozinho', 'Caetano Veloso', 'Fácil', 'Composição de Peninha que ganhou nova projeção na voz de Caetano em Prenda Minha.', 'O título descreve quem está sem companhia.'],
    ['Descobridor dos Sete Mares', 'Tim Maia', 'Fácil', 'Clássico dançante que passa por praias brasileiras e se apresenta como uma viagem marítima.', 'O título traz um número por extenso.'],
    ['Não Quero Dinheiro (Só Quero Amar)', 'Tim Maia', 'Fácil', 'Um dos sucessos mais dançantes de Tim Maia opõe riqueza material e afeto.', 'O título nega que a prioridade seja ficar rico.'],
    ['Sina', 'Djavan', 'Médio', 'Faixa de Luz que ficou conhecida pelo verbo inventado a partir do sobrenome de Caetano Veloso.', 'O título é sinônimo de destino.'],
    ['Oceano', 'Djavan', 'Fácil', 'Balada de Djavan cuja letra trata a distância amorosa com imagens do mar.', 'O título nomeia uma extensão de água salgada.'],
    ['O Que É, O Que É?', 'Gonzaguinha', 'Fácil', 'Canção que faz uma pergunta sobre a vida e responde com um refrão otimista.', 'O título soa como o começo de uma adivinha.'],
    ['Construção', 'Chico Buarque', 'Médio', 'A faixa de 1971 conta o último dia de um operário com versos que trocam as palavras finais a cada nova versão da cena.', 'O título nomeia o trabalho do personagem.'],
    ['Trem-Bala', 'Ana Vilela', 'Fácil', 'A canção se espalhou na internet com voz e violão e fala de presença, afeto e passagem do tempo.', 'O título usa um veículo muito veloz como metáfora.'],
    ['Velha Infância', 'Tribalistas', 'Fácil', 'Parceria de Marisa Monte, Arnaldo Antunes e Carlinhos Brown que associa amizade, sonhos e amor.', 'O título junta um adjetivo de idade a uma fase da vida.'],
    ['Apesar de Você', 'Chico Buarque', 'Médio', 'A canção fala a um interlocutor autoritário e contrapõe a repressão do presente à esperança no amanhã.', 'O título começa como uma ressalva dirigida a alguém.'],
    ['Tropicália', 'Caetano Veloso', 'Médio', 'Canção que reúne imagens contraditórias do Brasil e virou símbolo do movimento tropicalista.', 'Seu nome também é o de uma obra de Hélio Oiticica.'],
    ['Resposta ao Tempo', 'Nana Caymmi', 'Médio', 'Na canção, a passagem dos anos ganha personalidade e vira interlocutora da cantora.', 'O título diz a quem a mensagem é dirigida.'],
  ],
  'Samba e pagode': [
    ['Deixa a Vida Me Levar', 'Zeca Pagodinho', 'Fácil', 'Um dos sambas mais conhecidos de Zeca expressa gratidão e a ideia de seguir o fluxo.', 'O título entrega a direção à própria vida.'],
    ['Caviar', 'Zeca Pagodinho', 'Fácil', 'O narrador brinca com uma iguaria que só conhece por ouvir falar.', 'A iguaria vem de ovas de peixe.'],
    ['Verdade', 'Zeca Pagodinho', 'Fácil', 'Samba romântico com autoria de Nelson Rufino e Carlinhos Santana, muito lembrado na voz de Zeca.', 'O título é o oposto de mentira.'],
    ['Tá Escrito', 'Grupo Revelação', 'Fácil', 'Pagode sobre perseverança que usa a imagem de uma roseira antes de dar flor.', 'O título sugere que o futuro já foi colocado no papel.'],
    ['Deixa Acontecer', 'Grupo Revelação', 'Fácil', 'O grupo pede calma a duas pessoas que estão começando a se envolver.', 'O título incentiva a não forçar o andamento das coisas.'],
    ['Depois do Prazer', 'Só Pra Contrariar', 'Fácil', 'Pagode romântico na voz de Alexandre Pires sobre estar com alguém enquanto se pensa em outra pessoa.', 'O título começa com uma indicação de tempo.'],
    ['Que Se Chama Amor', 'Só Pra Contrariar', 'Médio', 'Faixa de estreia do grupo que tenta dar nome a uma dor de saudade.', 'O título termina com o nome do sentimento.'],
    ['Cheia de Manias', 'Raça Negra', 'Fácil', 'A banda de Luiz Carlos virou presença obrigatória nas festas com este pagode sobre a pessoa que o narrador não consegue entender.', 'O título descreve alguém com muitos hábitos peculiares.'],
    ['É Tarde Demais', 'Raça Negra', 'Fácil', 'Uma pessoa tenta voltar, mas encontra a porta emocional fechada no clássico da banda paulista.', 'O título diz que já passou do momento.'],
    ['Livre pra Voar', 'Exaltasamba', 'Fácil', 'O grupo usa a ideia de levantar voo para falar de liberdade numa relação.', 'O título junta liberdade e um verbo ligado a pássaros.'],
    ['A Amizade', 'Fundo de Quintal', 'Médio', 'O grupo que nasceu nas rodas do Cacique de Ramos canta sobre um vínculo que resiste ao tempo.', 'O título nomeia a relação entre amigos.'],
    ['O Mundo É um Moinho', 'Cartola', 'Médio', 'Samba em tom de conselho que associa as desilusões da vida a um mecanismo que tritura.', 'O título compara o mundo a uma máquina de moer.'],
    ['As Rosas Não Falam', 'Cartola', 'Fácil', 'O narrador vai ao jardim em busca de consolo depois de lembrar de um amor.', 'O título nega que certas flores tenham voz.'],
    ['Não Deixe o Samba Morrer', 'Alcione', 'Fácil', 'A Marrom canta o pedido de quem passa adiante a responsabilidade por manter a tradição na avenida.', 'O título defende a sobrevivência de um gênero musical.'],
    ['O Mar Serenou', 'Clara Nunes', 'Médio', 'Um samba que aproxima a dança na areia e o movimento das águas em volta da personagem.', 'O título descreve o oceano ficando calmo.'],
    ['Sonho Meu', 'Maria Bethânia e Gal Costa', 'Médio', 'O dueto de Álibi interpreta um samba de Dona Ivone Lara e Délcio Carvalho sobre saudade.', 'O título fala de uma imagem que pertence a quem está dormindo.'],
  ],
  Forró: [
    ['Asa Branca', 'Luiz Gonzaga', 'Fácil', 'A seca obriga o narrador a sair do sertão, deixando para trás a pessoa que ama.', 'O título é o nome de uma ave associada ao sertão.'],
    ['Xote das Meninas', 'Luiz Gonzaga', 'Fácil', 'Uma jovem muda de comportamento, e o pai demora a entender que ela está apaixonada.', 'O título menciona um ritmo de dança.'],
    ['Esperando na Janela', 'Gilberto Gil', 'Fácil', 'A gravação de Gil fez parte da trilha de Eu Tu Eles e conta a alegria de reencontrar um amor.', 'O título diz onde alguém ficou esperando.'],
    ['Rindo à Toa', 'Falamansa', 'Fácil', 'Hit do forró universitário que transforma saudade e tristeza em vontade de sorrir.', 'O título descreve um riso sem motivo aparente.'],
    ['Xote dos Milagres', 'Falamansa', 'Fácil', 'O grupo combina sanfona e uma declaração insistente de amor em seu primeiro álbum.', 'O título junta um ritmo e acontecimentos extraordinários.'],
    ['Meu Cenário', 'Flávio José', 'Médio', 'O cantor paraibano descreve a vontade de ter a pessoa amada junto dele, usando referências a palco e representação.', 'O título menciona o espaço onde uma cena acontece.'],
    ['Eu Só Quero um Xodó', 'Dominguinhos', 'Fácil', 'Composição de Dominguinhos e Anastácia que associa solidão à falta de alguém para amar.', 'A palavra final pode significar um amor querido.'],
    ['Colo de Menina', 'Rastapé', 'Médio', 'Um dos sucessos do forró universitário do grupo usa o aconchego de um abraço como imagem de sossego.', 'O título menciona onde alguém pode se aninhar.'],
    ['A Natureza das Coisas', 'Flávio José', 'Médio', 'Forró composto por Accioly Neto que fala de paciência e lembra que tudo chega no seu tempo.', 'O título se refere ao jeito natural de as coisas acontecerem.'],
    ['Você Não Vale Nada', 'Calcinha Preta', 'Médio', 'O forró eletrônico ganhou projeção nacional como tema da personagem Norminha em Caminho das Índias.', 'O título expressa um julgamento bem pouco generoso.'],
    ['A Vida do Viajante', 'Luiz Gonzaga', 'Médio', 'O Rei do Baião descreve estrada, paisagens e saudades numa composição com Hervé Cordovil.', 'O título resume a rotina de quem vive na estrada.'],
  ],
  'Funk e rap': [
    ['Rap da Felicidade', 'Cidinho & Doca', 'Fácil', 'Clássico do funk carioca que contrapõe o desejo de viver em paz à violência vivida na favela.', 'O título tem o nome de um estilo e um sentimento.'],
    ['Glamurosa', 'MC Marcinho', 'Fácil', 'O Príncipe do Funk canta um elogio a uma mulher que chama atenção no baile.', 'O título é um adjetivo associado a elegância.'],
    ['Cerol na Mão', 'Bonde do Tigrão', 'Fácil', 'Sucesso dançante do começo dos anos 2000 cujo título traz uma referência a pipas.', 'O título diz onde está o material usado na linha.'],
    ['Baile de Favela', 'MC João', 'Fácil', 'Hit do funk paulista que menciona diferentes comunidades associadas a festas.', 'O título diz qual é o evento e de onde ele vem.'],
    ['Bum Bum Tam Tam', 'MC Fioti', 'Fácil', 'Um trecho de flauta de Bach virou a base de um funk conhecido internacionalmente.', 'O título imita sons com sílabas repetidas.'],
    ['Vida Loka (Parte 2)', 'Racionais MC’s', 'Médio', 'Faixa de Nada como um Dia após o Outro Dia que abre com reflexões sobre adversidade e dinheiro.', 'O título indica uma continuação e usa uma grafia com K.'],
    ['Diário de um Detento', 'Racionais MC’s', 'Fácil', 'O rap reconstitui o massacre do Carandiru a partir da perspectiva de quem estava preso.', 'O título descreve um registro escrito por uma pessoa encarcerada.'],
    ['Não Existe Amor em SP', 'Criolo', 'Fácil', 'Faixa de Nó na Orelha que pinta uma capital brasileira como lugar de solidão e contradições.', 'O título abrevia o nome da cidade.'],
    ['AmarElo', 'Emicida com Majur e Pabllo Vittar', 'Fácil', 'Faixa-título que traz um trecho de uma gravação de Belchior e transforma sobrevivência em afirmação coletiva.', 'O nome junta uma cor a palavras ligadas a afeto e conexão.'],
    ['Levanta e Anda', 'Emicida com Rael', 'Médio', 'A parceria usa a ideia de erguer o corpo e seguir em frente para falar de superação.', 'O título é formado por duas ações no imperativo.'],
    ['Negro Drama', 'Racionais MC’s', 'Médio', 'Mano Brown e Edi Rock alternam experiências de racismo, sucesso e desigualdade nessa faixa de 2002.', 'O título reúne um adjetivo e o nome de um tipo de narrativa.'],
    ['Capítulo 4, Versículo 3', 'Racionais MC’s', 'Médio', 'A faixa de Sobrevivendo no Inferno começa com dados sobre violência antes de entrar no rap.', 'O título está no formato de uma referência bíblica.'],
    ['Mandume', 'Emicida com Drik Barbosa, Amiri, Rico Dalasam, Muzzike e Raphão Alaafin', 'Médio', 'Várias vozes se alternam numa faixa de Sobre Crianças, Quadris, Pesadelos e Lições de Casa.', 'O título é o nome de um rei africano.'],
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
