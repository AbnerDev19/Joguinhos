import { wordBank } from '../src/games/impostor/words';
import { questionCategories, questionsIn } from '../src/games/most-likely/questions';
import { drawingSuggestions } from '../src/games/drawing-telephone/content';
import { game as city } from '../src/games/sleeping-city';
import { triviaCategories } from '../src/games/convincing-lie/content';
import { stopCategories } from '../src/games/stop/content';
import { identities } from '../src/games/who-am-i/content';
import { islandEvents } from '../src/games/survival-island/content';
import { localMusicProvider, musicGenres } from '../src/games/music-quiz/content';
import { storyPrompts } from '../src/games/chaotic-story/content';
import { syncQuestions } from '../src/games/sync/content';

const catalog: Record<string, Readonly<Record<string, readonly unknown[]>>> = {
  impostor: wordBank,
  'most-likely': Object.fromEntries(questionCategories.map(category => [category, questionsIn(category)])),
  'drawing-telephone': drawingSuggestions,
  'sleeping-city': { Regras: city.rules },
  'convincing-lie': triviaCategories,
  stop: { Categorias: stopCategories },
  'who-am-i': identities,
  'survival-island': Object.groupBy(islandEvents, event => event.kind) as Record<string, readonly unknown[]>,
  'music-quiz': Object.fromEntries(musicGenres.map(genre => [genre, localMusicProvider.challenges(genre)])),
  'chaotic-story': storyPrompts,
  sync: syncQuestions,
};
const selected = process.argv[2];
if (selected && !Object.hasOwn(catalog, selected)) throw new Error('Jogo desconhecido: ' + selected);
if (!selected) {
  for (const [id, groups] of Object.entries(catalog)) {
    console.log(id, Object.values(groups).reduce((total, group) => total + group.length, 0));
  }
} else {
  const records = Object.entries(catalog[selected]).flatMap(([category, group]) => group.map((item, index) => ({
    game_id: selected, category, position: index + 1, item,
  })));
  const data = JSON.stringify(records);
  if (data.includes('$caos_content$')) throw new Error('O conteúdo contém o delimitador SQL.');
  console.log(`insert into caos_private.local_game_content (game_id, category, position, item)
select game_id, category, position, item
from jsonb_to_recordset($caos_content$${data}$caos_content$::jsonb)
as content(game_id text, category text, position integer, item jsonb)
on conflict (game_id, category, position) do update set item = excluded.item;`);
}
