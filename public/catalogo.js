// Catálogo da loja. preco:null = sob consulta; sob:1 = sempre feito por encomenda; grupo = promoção por quantidade.
window.PROMOS={
 "amig": {
  "min": 2,
  "preco": 18,
  "nome": "Amigurumis"
 },
 "enf": {
  "min": 2,
  "preco": 8,
  "nome": "Enfeites com nome"
 },
 "luxo": {
  "min": 2,
  "preco": 20,
  "nome": "Árvore Luxo"
 },
 "caixa": {
  "min": 6,
  "preco": 12,
  "nome": "Caixinhas"
 },
 "marc": {
  "pacote": 3,
  "preco": 10,
  "nome": "Marcadores de taça"
 }
};
window.CATALOGO=[
{"id": "porta-caneta", "nome": "Porta-caneta profissões personalizado", "cats": ["Personalizados", "Decoração"], "desc": "Porta-caneta personalizado de acordo com a profissão que você preferir.", "preco": 60.0, "campo": {"rotulo": "Qual profissão?", "obrig": true}, "sob": 1},
{"id": "jesus-balanco", "nome": "Jesus e Balanço", "cats": ["Religiosos", "Decoração"], "desc": "Jesus no balanço para carro. As peças podem ser compradas separadamente.", "preco": null, "rotuloOp": "Peça", "ops": [{"id": "o0", "nome": "Jesus 6 cm", "preco": 25.0}, {"id": "o1", "nome": "Balanço", "preco": 10.0}]},
{"id": "caixinha", "nome": "Caixinha de presente", "cats": ["Personalizados"], "desc": "Caixinha de presente em tamanho ideal para bombom. Ótima para lembrancinha.", "preco": 15.0, "grupo": "caixa", "semFoto": 1},
{"id": "cachorro-natalino", "nome": "Cachorro natalino personalizado", "cats": ["Natal", "Colecionáveis", "Decoração"], "desc": "Cachorro natalino personalizado e pintado à mão.", "preco": null, "sob": 1},
{"id": "kit-1-natal", "nome": "Kit Meu 1º Natal", "cats": ["Natal", "Kits", "Decoração"], "desc": "Acompanha bandeja P, árvore natalina, Papai Noel amigurumi e porta-retrato.", "preco": 65.0},
{"id": "casa-luminaria", "nome": "Casa luminária", "cats": ["Natal", "Decoração"], "desc": "Casa luminária natalina, já acompanha vela.", "preco": 40.0},
{"id": "headset-cs", "nome": "Suporte de headset CS", "cats": ["Colecionáveis", "Decoração"], "desc": "Suporte para headset ou fone de ouvido do Counter Strike.", "preco": 120.0},
{"id": "cortadores-8", "nome": "Kit de 8 cortadores de biscoito", "cats": ["Natal", "Kits"], "desc": "Kit com 8 cortadores de biscoito em tamanho médio.", "preco": 20.0},
{"id": "porta-retrato", "nome": "Porta-retrato Meu 1º Natal", "cats": ["Natal", "Personalizados"], "desc": "Porta-retrato natalino para eternizar o primeiro Natal do seu amor.", "preco": 12.0},
{"id": "arvore-luxo", "nome": "Árvore Luxo", "cats": ["Natal"], "desc": "Árvore de Natal com bolas douradas.", "preco": 22.0, "grupo": "luxo"},
{"id": "suporte-celular", "nome": "Suporte celular ajustável", "cats": ["Chaveiros"], "desc": "Suporte para celular ajustável em diferentes ângulos. Ocupa pouco espaço.", "preco": 12.0},
{"id": "marcador-taca", "nome": "Marcador de taça", "cats": ["Personalizados"], "desc": "Marcadores de taça ou copo personalizados com o seu nome.", "preco": 4.0, "grupo": "marc", "campo": {"rotulo": "Nome no marcador", "obrig": true}, "sob": 1},
{"id": "letreiro-logo", "nome": "Letreiro personalizado", "cats": ["Personalizados", "Decoração"], "desc": "Letreiro com a sua logomarca. Mande sua logo para mais ideias.", "preco": null, "campo": {"rotulo": "Qual é a sua logomarca?", "obrig": true}, "sob": 1},
{"id": "chaveiro-jesus", "nome": "Chaveiro Jesus tricô", "cats": ["Religiosos", "Chaveiros"], "desc": "Chaveiro de Jesus em pé com 6 cm, no estilo tricô.", "preco": 15.0},
{"id": "cortadores-7", "nome": "Kit cortador de biscoito", "cats": ["Natal", "Kits"], "desc": "7 unidades de cortadores.", "preco": 30.0},
{"id": "letreiro-natal", "nome": "Letreiro Feliz Natal", "cats": ["Natal", "Decoração"], "desc": "Letreiro vermelho para mesa, aparador ou cenário de Natal.", "preco": 25.0},
{"id": "enfeite-vermelho", "nome": "Enfeite com nome, vermelho", "cats": ["Natal", "Personalizados"], "desc": "Bola floco de neve para árvore, com o nome que você quiser.", "preco": 10.0, "grupo": "enf", "campo": {"rotulo": "Nome no enfeite", "obrig": true}, "sob": 1},
{"id": "presepio-simples", "nome": "Presépio simples", "cats": ["Religiosos"], "desc": "Sagrada Família dentro da estrela, com detalhes dourados.", "preco": 20.0},
{"id": "enfeite-pet", "nome": "Enfeite personalizado para pet", "cats": ["Natal", "Personalizados"], "desc": "Patinha para a árvore com o nome do seu pet.", "preco": 10.0, "grupo": "enf", "campo": {"rotulo": "Nome no enfeite", "obrig": true}, "sob": 1},
{"id": "jesus", "nome": "Jesus", "cats": ["Religiosos"], "desc": "Miniatura de Jesus sentado, delicada e cheia de detalhes. Linda para mesa, oratório ou presente.", "preco": null, "rotuloOp": "Tamanho", "ops": [{"id": "o0", "nome": "3 cm", "preco": 12.0}, {"id": "o1", "nome": "5 cm", "preco": 25.0}]},
{"id": "maria", "nome": "Maria", "cats": ["Religiosos"], "desc": "Miniatura de Nossa Senhora em oração, com manto azul e terço.", "preco": null, "rotuloOp": "Tamanho", "ops": [{"id": "o0", "nome": "3 cm", "preco": 18.0}, {"id": "o1", "nome": "5 cm", "preco": 25.0}]},
{"id": "ns-gracas", "nome": "Nossa Senhora das Graças", "cats": ["Religiosos"], "desc": "Imagem de 13 cm com acabamento branco e auréola dourada.", "preco": 40.0},
{"id": "porta-terco", "nome": "Porta-terço Nossa Senhora", "cats": ["Religiosos"], "desc": "Porta-terço de 13 cm inspirado no manto de Nossa Senhora Aparecida.", "preco": null, "rotuloOp": "Acabamento", "ops": [{"id": "o0", "nome": "Toda branca", "preco": 40.0}, {"id": "o1", "nome": "Pintada à mão", "preco": 55.0}]},
{"id": "jesus-faixa", "nome": "Jesus com faixa vermelha", "cats": ["Religiosos"], "desc": "Jesus sentado com faixa vermelha, fé em cada detalhe. Consulte tamanhos.", "preco": 25.0},
{"id": "ore-confie", "nome": "Ore e Confie", "cats": ["Religiosos", "Kits"], "desc": "Letreiro “Ore e confie” com Jesus 3 cm sobre bandeja canelada. Compre o kit completo ou as peças separadas.", "preco": null, "rotuloOp": "Composição", "ops": [{"id": "kit", "nome": "Kit completo", "preco": 50, "cores": ["Bege com marrom, bandeja bege", "Marrom com bege, bandeja bege", "Preto com bege, bandeja bege", "Branco com preto, bandeja preta", "Branco com marrom, bandeja marrom"]}, {"id": "letreiro", "nome": "Só o letreiro", "preco": 20, "cores": ["Bege com marrom", "Marrom com bege", "Preto com bege", "Branco com preto", "Branco com marrom"]}, {"id": "bandeja", "nome": "Só a bandeja", "preco": 20, "cores": ["Bege", "Preta", "Marrom"]}, {"id": "jesus3", "nome": "Só Jesus 3 cm", "preco": 10}]},
{"id": "kit-fe", "nome": "Kit Fé que Acolhe", "cats": ["Religiosos", "Kits"], "desc": "Kit com 4 itens: letreiro “Ore e confie”, Jesus, cadeira de balanço e bandeja. Um presente que acolhe.", "preco": 68.0, "de": 80.0},
{"id": "presepio-fe", "nome": "Presépio Natal com Fé", "cats": ["Religiosos", "Natal", "Decoração"], "desc": "Sagrada Família perolada com árvore de Natal e bandeja canelada.", "preco": 69.99},
{"id": "enfeite-verde", "nome": "Enfeite com nome, verde", "cats": ["Natal", "Personalizados"], "desc": "Bola floco de neve para a árvore, com o nome que você quiser.", "preco": 10.0, "grupo": "enf", "campo": {"rotulo": "Nome no enfeite", "obrig": true}, "sob": 1},
{"id": "noel", "nome": "Papai Noel amigurumi", "cats": ["Natal", "Amigurumis"], "desc": "Textura de tricô impressa em 3D. Fofura garantida para a decoração.", "preco": 20.0, "grupo": "amig"},
{"id": "boneco-neve", "nome": "Boneco de Neve amigurumi", "cats": ["Natal", "Amigurumis"], "desc": "Com cartola e cachecol vermelho, em textura de tricô.", "preco": 20.0, "grupo": "amig"},
{"id": "biscoitinho", "nome": "Biscoitinho amigurumi", "cats": ["Natal", "Amigurumis"], "desc": "O boneco de gengibre mais simpático do Natal.", "preco": 20.0, "grupo": "amig"},
{"id": "rena", "nome": "Rena amigurumi", "cats": ["Natal", "Amigurumis"], "desc": "Renazinha de nariz vermelho em textura de tricô.", "preco": 20.0, "grupo": "amig"},
{"id": "ursinho", "nome": "Ursinho amigurumi", "cats": ["Natal", "Amigurumis"], "desc": "Ursinho polar com gorro de Papai Noel.", "preco": 20.0, "grupo": "amig"},
{"id": "arvore", "nome": "Árvore de Natal", "cats": ["Natal", "Amigurumis", "Decoração"], "desc": "Árvore em camadas com estrela dourada.", "preco": 20.0, "grupo": "amig"},
{"id": "bandeja", "nome": "Bandeja canelada", "cats": ["Natal", "Decoração"], "desc": "Bandeja oval canelada para montar seu cenário de Natal.", "preco": null, "rotuloOp": "Tamanho", "ops": [{"id": "o0", "nome": "P", "preco": 20.0}, {"id": "o1", "nome": "M", "preco": 30.0}]},
{"id": "kit-amigurumis", "nome": "Kit Natal Amigurumis completo", "cats": ["Natal", "Amigurumis", "Kits"], "desc": "Bandeja e 6 amigurumis: Papai Noel, Boneco de Neve, Biscoitinho, Rena, Ursinho e Árvore.", "preco": 108.0, "de": 120.0},
{"id": "cenario-natal", "nome": "Cenário Feliz Natal", "cats": ["Natal", "Decoração"], "desc": "Letreiro “Feliz Natal” com Papai Noel, árvore, boneco de neve e rena sobre bandeja.", "preco": 94.5, "de": 105.0},
{"id": "salsichinha", "nome": "Salsichinha natalino + chaveiro", "cats": ["Natal", "Personalizados"], "desc": "Cachorrinho com gorro e cachecol, mais chaveiro com o nome do pet.", "preco": null, "campo": {"rotulo": "Nome do pet (chaveiro)", "obrig": false}, "sob": 1},
{"id": "furia-luz", "nome": "Fúria da Luz", "cats": ["Decoração"], "desc": "Estátua Fúria da Luz, de 10 a 13 cm.", "preco": 50.0},
{"id": "banguela", "nome": "Banguela, Fúria da Noite", "cats": ["Colecionáveis"], "desc": "Um toque de fantasia para sua coleção: dragãozinho preto de olhos verdes, de 10 a 13 cm.", "preco": 50.0},
{"id": "boneco-personalizado", "nome": "Boneco colecionável personalizado", "cats": ["Colecionáveis", "Personalizados"], "desc": "Seu ídolo, personagem ou alguém especial em versão colecionável, pintado à mão, com nome na base.", "preco": null, "campo": {"rotulo": "Quem ou qual personagem?", "obrig": false}, "sob": 1},
{"id": "porta-treco", "nome": "Chaveiro porta-treco", "cats": ["Chaveiros"], "desc": "Mini pote com tampa de rosca e textura, para guardar brinquinhos, remédios ou lembrancinhas.", "preco": null, "rotuloOp": "Tamanho", "ops": [{"id": "o0", "nome": "P", "preco": 7.0}, {"id": "o1", "nome": "M", "preco": 12.0}]},
{"id": "chaveiro-letra", "nome": "Chaveiro personalizado", "cats": ["Personalizados", "Chaveiros"], "desc": "Chaveiro em duas cores com a letra que você escolher. Ótimo para lembrancinhas e empresas.", "preco": null, "campo": {"rotulo": "Letra ou inicial", "obrig": false}, "sob": 1},
{"id": "aerofolio", "nome": "Porta-chaves Aerofólio", "cats": ["Decoração", "Colecionáveis"], "desc": "Porta-chaves de parede no formato de traseira de carro esportivo, com ganchos.", "preco": null}
];
// Postagens do Instagram mostradas no catálogo. Novas podem ser incluídas pela equipe.
window.INSTA = [
 {
  "img": "img/insta-golden.jpg",
  "alt": "Golden retriever natalino feito em 3D ao lado da foto do pet"
 },
 {
  "img": "img/insta-trofeus-lideranca.jpg",
  "alt": "Troféus personalizados para homenagem"
 },
 {
  "img": "img/insta-trofeus-casa.jpg",
  "alt": "Troféus coloridos para colaboradores"
 },
 {
  "img": "img/insta-trofeus-lider.jpg",
  "alt": "Troféus pretos e dourados com nomes"
 },
 {
  "img": "img/insta-chaveiro.jpg",
  "alt": "Chaveiro Jesus de tricô na mão"
 },
 {
  "img": "img/insta-primeiro-aninho.jpg",
  "alt": "Cavalinhos de balanço para festa de um ano"
 }
];
// Sugestões de acabamento para peças impressas em 3D.
window.ACABAMENTOS = ["Natural (camadas aparentes)", "Lixado", "Lixado com primer", "Pintado à mão", "Verniz brilhante", "Verniz fosco", "Efeito seda", "Efeito mármore", "Efeito madeira", "Metalizado", "Perolado", "Brilha no escuro"];
