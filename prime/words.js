// A small dictionary for the daughter: every character she knows, and the common pairs, with a plain English meaning.
// It was made by a language model. No person who reads Chinese has checked it.
const WORDS = (() => {
  const single = `
一 one|七 seven|三 three|上 above|下 below|不 not|世 world|中 within|久 long|之 of|也 also|了 .|二 two|亦 also|亮 bright|人 person|什 what|今 now|他 he|以 with|似 like|住 stay|何 what|你 you|來 come|依 lean|侯 marquis|信 letter|個 .|們 .|候 wait|做 do|債 debt|像 like|價 price|先 first|光 light|兒 child|入 enter|兩 two|兮 oh|共 together|再 again|冬 winter|冷 cold|出 out|分 part|初 first|別 parting|到 arrive|刻 moment|前 before|十 ten|千 thousand|午 noon|半 half|原 origin|去 go|又 again|及 and|句 line|只 only|叫 call|可 can|同 same|名 name|君 you|吧 .|吹 blow|吻 kiss|吾 I|呀 ah|告 tell|呢 .|呼 breathe|和 and|哪 where|唱 sing|啊 ah|問 ask|啦 .|喊 shout|喚 call|喜 joy|嗎 .|嘛 .|四 four|回 return|在 here|地 ground|塵 dust|夏 summer|夕 evening|多 many|夜 night|夠 enough|夢 dream|天 sky|太 too|女 daughter|她 she|好 good|如 like|妳 you|妹 sister|姊 sister|姐 sister|娘 mother|子 child|字 word|季 season|學 learn|完 finish|宵 night|家 home|寂 silent|寄 send|寒 cold|寫 write|寸 inch|將 will|尋 seek|小 small|少 few|就 then|山 mountain|已 already|帶 bring|年 year|幸 luck|幾 how many|弦 string|影 shadow|待 wait|很 very|後 after|得 get|從 from|復 again|微 faint|心 heart|忘 forget|念 miss|怎 how|怕 fear|思 think|情 feeling|想 miss|意 meaning|愛 love|慢 slow|憶 remember|懷 embrace|戀 love|成 become|我 I|戲 play|戴 wear|所 what|手 hand|才 only then|把 take|換 change|搬 move|故 old|教 teach|敢 dare|新 new|方 place|於 at|日 day|早 early|明 bright|昔 long ago|星 star|春 spring|昨 yesterday|是 is|時 time|晚 late|暖 warm|曲 song|更 more|曾 once|最 most|會 will|月 moon|有 have|望 gaze|朝 morning|期 date|木 wood|未 not yet|朵 bloom|杯 cup|枝 branch|桃 peach|梨 pear|樂 joy|樣 way|樹 tree|橋 bridge|次 time|欲 wish|歌 song|歡 joy|此 this|歲 year|歸 return|每 every|水 water|永 forever|汝 you|江 river|沒 not|流 flow|淚 tear|深 deep|清 clear|滴 drop|滿 full|漢 Han|潮 tide|火 fire|為 for|無 without|然 so|煙 smoke|照 shine|燈 lamp|片 petal|猶 still|玉 jade|珠 pearl|琴 zither|甚 very|生 life|留 stay|當 when|疼 cherish|白 white|百 hundred|的 ’s|皆 all|盈 brimming|盞 cup|盡 end|直 straight|相 each other|看 see|真 true|眼 eye|睡 sleep|知 know|碎 broken|秋 autumn|空 empty|穿 wear|窗 window|童 child|笑 laugh|第 number|等 wait|答 answer|紅 red|紙 paper|終 end|給 give|絲 silk|經 pass|總 always|繡 embroider|美 beauty|老 old|者 one|而 yet|耳 ear|聞 hear|聲 voice|聽 listen|能 can|自 self|至 until|與 and|舊 old|舟 boat|色 color|花 flower|若 if|草 grass|荷 lotus|華 splendor|萬 ten thousand|落 fall|葉 leaf|著 .|藍 blue|處 place|蝶 butterfly|螢 firefly|行 walk|衣 robe|袖 sleeve|裏 in|裡 in|要 want|見 see|親 dear|覺 feel|言 words|記 remember|許 promise|訴 tell|詩 poem|話 words|說 say|誰 who|謝 thank|識 know|讓 let|貓 cat|買 buy|賣 sell|走 walk|起 rise|越 cross|路 road|身 body|輕 light|輪 wheel|返 return|這 this|逢 meet|遍 once over|過 past|道 way|遠 far|遲 late|還 still|邊 side|那 that|都 all|酒 wine|醉 drunk|醒 wake|里 mile|重 again|金 gold|鈴 bell|長 long|門 door|開 open|間 between|隨 follow|雙 pair|離 leave|雨 rain|雪 snow|雲 cloud|霜 frost|青 green|面 face|音 sound|響 echo|頁 page|頭 head|願 wish|風 wind|飛 fly|餘 left over|香 fragrance|髮 hair|魂 soul|麼 .|黃 yellow|點 dot`;
  const pairs = `
我的 my|你的 your|妳的 your|她的 her|他的 his|誰的 whose|我們 we|你們 you|她們 they|他們 they|人們 people|今夜 tonight|今夕 tonight|今宵 tonight|今晚 tonight|今日 today|今天 today|今年 this year|今生 this life|明年 next year|明日 tomorrow|明天 tomorrow|明月 bright moon|昨夜 last night|昨天 yesterday|來年 next year|來生 next life|去年 last year|一年 one year|年年 year after year|歲歲 year upon year|歲月 the years|日月 sun and moon|夜夜 every night|月月 every month|天天 every day|月亮 moon|月兒 moon|月光 moonlight|月色 moonlight|月影 moon shadow|花兒 little flower|花開 flowers open|花落 flowers fall|花影 flower shadow|風兒 wind|風吹 wind blows|名字 name|時候 time|時光 time|聽見 hear|聽到 hear|看見 see|夢見 dream of|夢裏 in dreams|夢裡 in dreams|心裏 in the heart|心裡 in the heart|手裏 in hand|手裡 in hand|夜裏 in the night|夜裡 in the night|杯裏 in the cup|杯裡 in the cup|風裏 in the wind|風裡 in the wind|這裏 here|這裡 here|那裏 there|那裡 there|哪裏 where|哪裡 where|記得 remember|不記得 don’t remember|覺得 feel|知道 know|不知道 don’t know|不知 not knowing|忘了 forgot|忘記 forget|來了 came|回來 come back|回來了 came back|歸來 come home|回家 go home|還在 still here|還有 there is still|還是 still|沒有 there is no|不是 is not|不會 will not|不要 don’t|不能 cannot|想你 miss you|愛你 love you|愛我 love me|喜歡 like|知音 kindred spirit|原來 so it was|什麼 what|怎麼 how|那麼 so|這麼 so|多少 how many|一個 a|一朵 a|一盞 a|一點 a little|一起 together|一生 a lifetime|一夜 one night|一聲 a sound|一樣 the same|一夕 one evening|一歲 a year older|一片 a|一次 once|一句 a line|如今 now|若是 if|那年 that year|那時 back then|當年 that year|從前 long ago|以前 before|以後 after|最後 at last|後來 later|千年 a thousand years|百年 a hundred years|三百 three hundred|千里 a thousand miles|萬里 ten thousand miles|衣兒 little robe|女兒 daughter|青兒 Qing-er|小小 tiny|輕輕 softly|慢慢 slowly|深深 deeply|聲聲 sound upon sound|人生 a life|人間 the human world|世間 this world|相思 longing|相見 meet|相逢 meet|思念 longing|想念 miss|多情 tender|無聲 silent|落葉 falling leaves|葉落 leaves fall|梨花 pear blossom|桃花 peach blossom|雪花 snowflake|春風 spring wind|秋風 autumn wind|春天 spring|秋天 autumn|冬天 winter|夏天 summer|春來 spring comes|雨聲 sound of rain|風雨 wind and rain|風雪 wind and snow|舊時 old days|一直 always|永遠 forever|也是 is also|都是 all is|就是 just is|可是 but|只是 only|只有 only|為你 for you|為我 for me|給你 to you|給我 to me|給她 to her|告訴 tell|多年 many years|你好 hello|謝謝 thank you|天地 heaven and earth|江水 river water|流水 flowing water|眼淚 tears|淚水 tears|燈火 lamplight|兩人 two people|二人 two people|出來 come out|起來 rise|過去 the past|過了 passed|開了 opened|落了 fell|走了 left|說了 said|唱了 sang|聽了 listened|想了 thought|有人 someone|無人 no one|那個 that|這個 this|每個 each|有我 I am there|夜來 night comes|風來 wind comes|不完 without end|也在 am here too|我們的 our|你們的 your|她們的 their|他們的 their|也來 come too|也來了 came too|來時 arriving|花開時 when flowers bloom|有我的 have my|有你的 have your|時來 time comes|的時候 when|愛了 loved|忘不了 cannot forget|唱給 sing to|寫給 write to|說給 tell|在一起 together|一起來 come together|回來時 on coming back|聲音 voice|夜雨 night rain|山中 in the mountains|雪中 in the snow|雨中 in the rain|夢中 in a dream|心中 in the heart|風中 in the wind|月下 under the moon|花下 under the flowers|樹下 under the tree|一枝 a branch|一字 a word|一句話 a sentence|一一 one by one|初生 newborn|聽說 hear tell|願意 am willing|花謝 flowers wither|雪落 snow falls|雨落 rain falls|日日 day after day|千千 thousands|日子 days|生日 birthday|醒來 wake up|樂曲 music|歌聲 singing|句子 sentence|寫字 write|有時 sometimes|春來了 spring is here|夏來了 summer is here|秋來了 autumn is here|冬來了 winter is here|也愛你 love you too|也愛我 love me too|也想你 miss you too|好愛你 love you so|好愛我 love me so|好想你 miss you so|枝上 on the branch|樹上 in the tree|山上 on the mountain|天上 in the sky|水上 on the water|路上 on the road|心上 on the heart|夢你 dream of you|夢我 dream of me|賣了 sold|買了 bought|寫了 wrote|醒了 woke|醉了 drunk now|老了 grown old|睡了 asleep|笑了 laughed|看了 looked|問了 asked|等了 waited|去了 gone|到了 arrived|別了 parted|冷了 grown cold|晚了 too late|久了 so long|遠了 far now|多了 more now|好了 enough now|碎了 broken|空了 empty now`;
  const read = (all, into) => { for (const e of all.trim().split('|')) { const [a, ...b] = e.trim().split(' '); into.set(a, b.join(' ')); } return into; };
  return read(pairs, read(single, new Map()));
})();
// ---- her lines in plain English ----
// A small grammar turns each of her sentences into an English one: who, when, how, the verb, and what it touches. It was written by a
// language model for the 383 characters she knows. Where a sentence doesn't hold together in Chinese, its pieces are translated one by one.
const say = (() => {
  const LEX = new Map(), add = (kind, list) => { for (const e of list.trim().split('|')) { const [w, ...m] = e.trim().split(' '); if (!LEX.has(w)) LEX.set(w, {}); LEX.get(w)[kind] = m.join(' '); } };
  // Pronouns: I, me, my, mine.
  add('p', '我 I,me,my,mine|吾 I,me,my,mine|你 you,you,your,yours|妳 you,you,your,yours|君 you,you,your,yours|汝 you,you,your,yours|他 he,him,his,his|她 she,her,her,hers|我們 we,us,our,ours|你們 you,you,your,yours|他們 they,them,their,theirs|她們 they,them,their,theirs|誰 who,who,whose,whose');
  // Nouns as they stand alone; after ";" as they are after "my" or "a". A plus marks a plural.
  add('n', `月 the moon|月兒 the moon|月亮 the moon|明月 the bright moon|月光 the moonlight|月色 the moonlight|月影 the moon’s shadow;moon shadow|星 the stars+;star|星星 the stars+;star|點點 little dots+;dots|日 the sun|日月 the sun and moon+|天 the sky|天地 heaven and earth+|地 the ground|風 the wind|風兒 the wind|春風 the spring wind|秋風 the autumn wind|雨 the rain|夜雨 night rain|雪 the snow|雪花 a snowflake;snowflake|雲 the clouds+;cloud|霜 frost|風雨 wind and rain+|風雪 wind and snow+|水 the water|江 the river|江水 the river water|流水 flowing water|潮 the tide|山 the mountain|火 fire|燈火 the lamplight|燈 the lamp|光 light|煙 smoke|塵 dust|影 the shadow|影子 the shadow
|花 the flowers+;flower|花兒 the little flower|花影 the flowers’ shadow;flower’s shadow|梨花 pear blossom|桃花 peach blossom|梨 the pear tree;pear|桃 the peach tree;peach|荷 the lotus|樹 the tree|葉 the leaves+;leaf|落葉 fallen leaves+|枝 the branch|枝兒 the little branch|草 the grass|木 wood|蝶 the butterfly|螢 the fireflies+;firefly|流螢 the fireflies+;firefly|貓 the cat|香 the scent
|春 spring|夏 summer|秋 autumn|冬 winter|春天 spring|夏天 summer|秋天 autumn|冬天 winter|年 the year|歲 the year|歲月 the years+;years|年月 the years+;years|歲日 the years+;years|日子 the days+;days|生日 the birthday|時光 time|時 the time|時候 the time|季 the season|夜 the night|夕 the evening|宵 the night|朝 the morning|午 noon|刻 the moment|初 the beginning
|娘 Mother;mother|娘親 Mother;mother|女兒 a daughter;daughter|女 a girl;girl|兒 a child;child|子 a child;child|童 a child;child|姊 sister|姐 sister|妹 little sister|人 people+;person|故人 an old friend;old friend|人們 people+|人間 the human world|世間 this world;world|世 the world|人生 a life;life|一生 a lifetime;whole life|生 life|知音 one who understands me;kindred spirit|有人 someone|無人 no one
|名字 the name|名 the name|聲音 the voice|聲 the voice|音 the sound|歌聲 the singing|歌 the song|曲 the tune|樂曲 the music|詩 a poem;poem|字 a word;word|句 a line;line|句子 a sentence;sentence|言 words+|話 words+;words|信 a letter;letter|紙 the paper|頁 the page|書 the book|意 the meaning|響 the echo|琴 the zither|弦 the string|鈴 the bell
|心 the heart|魂 the soul|夢 a dream;dream|愛 love|情 feeling;feelings|相思 longing|思念 longing|淚 tears+;tears|眼淚 tears+;tears|淚水 tears+;tears|樂 joy|歡 joy|喜 joy|美 beauty|手 the hand|眼 the eyes+;eyes|耳 the ear|面 the face|身 the body|頭 the head|髮 the hair|白髮 white hair;white hair|家 home|門 the door|窗 the window|路 the road|道 the way|橋 the bridge|舟 the boat|處 the place|方 the place|邊 the side|衣 the robe|衣兒 the little robe|袖 the sleeve|絲 silk|珠 the pearl|玉 jade|金 gold|杯 the cup|盞 the lamp|酒 the wine|茶 tea|價 the price|債 the debt|點 a dot;dot|雙 a pair;pair|色 the color|輪 the wheel|華 splendor|侯 the lord|歸期 the day of return|女兒紅 the wine for a daughter’s wedding|自己 myself|過去 the past|朵 a blossom;blossom|滴 a drop;drop|戲 the play|幸 luck|終 the end|分 a part;part|樣 the way|次 a time;time|期 the date|寸 an inch;inch|里 a mile;mile|片 a petal;petal|原 the plain`);
  // Verbs: now, past, and after a second comma the two forms for when nothing follows.
  add('v', `愛 love,loved|戀 love,loved|疼 cherish,cherished|喜歡 like,liked,like it,liked it|吻 kiss,kissed|懷 hold,held|聽見 hear,heard,hear it,heard it|聽到 hear,heard,hear it,heard it|聞 hear,heard,hear it,heard it|聽 listen to,listened to,listen,listened|聽說 hear,heard|看見 see,saw,see it,saw it|見 see,saw,see it,saw it|看 look at,looked at,look,looked|望 gaze at,gazed at,gaze,gazed|知道 know,knew|知 know,knew|識 know,knew|記得 remember,remembered|記 remember,remembered|憶 remember,remembered|想起 remember,remembered|想起來 remember,remembered|想 miss,missed,think,thought|想念 miss,missed|念 miss,missed|思念 miss,missed|思 think of,thought of,think,thought|覺得 feel,felt|覺 feel,felt|忘 forget,forgot|忘記 forget,forgot|怕 fear,feared,am afraid,was afraid
|說 say,said,speak,said it|告訴 tell,told|訴 tell,told|告 tell,told|問 ask,asked|答 answer,answered|唱 sing,sang|歌 sing,sang|唱起 start singing,started singing|喚 call,called|叫 call,called|喊 call out,called out|呼 call,called|笑 laugh,laughed|夢 dream of,dreamed of,dream,dreamed|夢見 dream of,dreamed of,dream,dreamed|寫 write,wrote,write,wrote it|學 learn,learned|教 teach,taught|謝 thank,thanked
|來 come,came|來到 come to,came to,come,came|過來 come over,came over|回去 go back,went back|歸去 go back,went back|走來 walk here,walked here|飛來 fly here,flew here|飛去 fly away,flew away|吹來 blow in,blew in|吹去 blow away,blew away|帶來 bring,brought|寫來 write,wrote|望去 gaze,gazed|說給 tell,told|唱給 sing to,sang to|寫給 write to,wrote to|聽得見 can hear,could hear,can hear it,could hear it|聽不見 can’t hear,couldn’t hear,can’t hear it,couldn’t hear it|看得見 can see,could see,can see it,could see it|看不見 can’t see,couldn’t see,can’t see it,couldn’t see it|忘不了 can’t forget,couldn’t forget|去 go,went|走 leave,left|行 walk,walked|回 return to,returned to,return,returned|回來 come back,came back|歸來 come home,came home|歸 come home,came home|返 return,returned|回家 go home,went home|出來 come out,came out|出 go out,went out|入 enter,entered|到 arrive,arrived|起 rise,rose|起來 get up,got up|響起 ring out,rang out|響起來 ring out,rang out|上來 come up,came up|下來 come down,came down|醒 wake,woke|醒來 wake up,woke up|睡 sleep,slept|飛 fly,flew|流 flow,flowed|落 fall,fell|開 open,opened|謝了 wither,withered|吹 blow,blew|照 shine on,shone on,shine,shone|過 pass,passed|留 stay,stayed|住 stay,stayed|等 wait for,waited for,wait,waited|待 wait for,waited for,wait,waited|候 wait for,waited for,wait,waited|離 leave,left|別 part from,parted from,part,parted|相見 meet,met|相逢 meet,met|逢 meet,met|隨 follow,followed|越 cross,crossed
|給 give,gave|寄 send,sent|帶 bring,brought|買 buy,bought,buy it,bought it|賣 sell,sold,sell it,sold it|穿 wear,wore|戴 wear,wore|得 get,got|做 do,did|尋 look for,looked for,search,searched|換 change,changed|搬 move,moved|繡 embroider,embroidered|讓 let,let|成 become,became|完 end,ended|盡 end,ended|依 lean on,leaned on|數 count,counted|共 share,shared|還 give back,gave back|要 want,wanted,want it,wanted it|想要 want,wanted,want it,wanted it|願 wish for,wished for,wish,wished|願意 want,wanted|欲 want,wanted`);
  add('a', '想家 homesick|亮 bright|久 long|冷 cold|寒 cold|好 good|微 faint|多 many|少 few|新 new|早 early|明 bright|晚 late|遲 late|暖 warm|滿 full|盈 full|盈盈 brimming|清 clear|白 white|紅 red|青 green|黃 yellow|藍 blue|美 beautiful|老 old|舊 old|故 old|輕 light|遠 far|長 long|香 fragrant|小 small|小小 tiny|深 deep|空 empty|碎 broken|醉 drunk|真 true|寂 silent|無聲 silent|好聽 lovely to hear|好看 lovely to see|不見了 gone|願意 willing|多情 tender|好的 good|親 dear|一樣 the same|同 the same|夠 enough|重 heavy|直 straight|孤 alone|如初 as it was at first|如新 like new');
  // When. An f is still to come, a p is past.
  add('t', '今夜 tonight|今夕 tonight|今宵 tonight|今晚 tonight|今日 today|今天 today|今年 this year|今生 in this life|明年 next year,f|來年 next year,f|明日 tomorrow,f|明天 tomorrow,f|來生 in the next life,f|以後 from now on,f|昨夜 last night,p|昨日 yesterday,p|昨天 yesterday,p|去年 last year,p|那年 that year,p|那一年 that year,p|當年 that year,p|那時 back then,p|從前 long ago,p|昔 long ago,p|以前 before,p|舊時 in the old days,p|這一年 this year|一年 one year|一歲 one year older|一日 one day|一月 one month|一夜 one night|一夕 one evening|千年 a thousand years|百年 a hundred years|萬年 ten thousand years|多年 many years|那麼多年 all those years|一年年 year by year|每一年 every year|每一歲 every year|哪一年 which year|年年 year after year|歲歲 year after year|一年一年 year after year|月月 every month|日日 day after day|天天 every day|夜夜 every night|每年 every year|每日 every day|每夜 every night|有時 sometimes|如今 now|今 now|一時 for a moment|一天 one day|一天一天 day by day|一世 for a lifetime|前年 two years ago,p|那時候 back then,p|此時 at this moment|最後 at last|後來 later|永遠 forever|永 forever');
  add('l', '夢裏 in dreams|夢裡 in dreams|夢中 in a dream|心裏 in the heart|心裡 in the heart|心中 in the heart|心上 on the heart|手裏 in the hand|手裡 in the hand|夜裏 in the night|夜裡 in the night|杯裏 in the cup|杯裡 in the cup|風裏 in the wind|風裡 in the wind|風中 in the wind|雨中 in the rain|雪中 in the snow|山中 in the mountains|月下 under the moon|花下 under the flowers|樹下 under the tree|枝上 on the branch|樹上 in the tree|山上 on the mountain|天上 in the sky|水上 on the water|水中 in the water|路上 on the road|這裏 here|這裡 here|那裏 there|那裡 there|哪裏 where|哪裡 where|何處 where|家裏 at home|家裡 at home|身邊 at the side|千里 a thousand miles away|萬里 ten thousand miles away');
  // Small words before the verb: where the English goes, first (1) or last (2).
  add('d', '也 too,2|亦 too,2|還 still,1|猶 still,1|還是 still,1|仍 still,1|都 all,1|皆 all,1|又 again,2|再 again,2|復 again,2|只 only,1|只是 only,1|就 ,1|便 ,1|才 only then,1|曾 once,1p|已 already,1p|總 always,1|總是 always,1|一直 always,1|永遠 forever,2|永 forever,2|一起 together,2|在一起 together,2|相 each other,2|輕輕 softly,2|慢慢 slowly,2|深深 deeply,2|很 so much,2|太 too much,2|好 so much,2|真 truly,1|真的 truly,1|更 even more,2|如今 now,2|今 now,2|一一 one by one,2|一次 once,2|早 long since,1|先 first,2|常 often,1');
  add('m', '會 will|將 will|可 can|能 can|可以 can|敢 dare to');
  add('x', '不 not|未 not yet|沒 did not|沒有 did not|不會 will not|不能 cannot|不要 do not|別 do not|莫 do not|不曾 never|從未 never');
  add('q', '一 a|一個 a|一朵 a|一片 a|一盞 a|一點 a little|一句 a line of|一聲 a sound of|一枝 a branch of|一字 a word of|一杯 a cup of|一滴 a drop of|一首 a|二 two|兩 two|兩個 two|三 three|四 four|七 seven|十 ten|百 a hundred|三百 three hundred|千 a thousand|萬 ten thousand|千千 thousands of|半 half a|幾 how many|多少 how many|每 every|每個 every|每一 every|每一個 every|那麼多 so many|此 this|這 this|這個 this|這一 this|那 that|那個 that|那一 that|何 what|什麼 what|甚麼 what');
  add('c', '可是 but|但 but|而 and yet|若 if|若是 if|原來 so|那麼 so|這麼 so|怎麼 how|怎 how|因為 because');
  add('e', '嗎 ?|麼 ?|呢 .|呀 oh|啊 oh|兮 oh|啦 .|嘛 .|吧 .');
  // Sentences and set phrases that don't follow the rules.
  const WHOLE = new Map(`想家 homesick|想家了 homesick|我想家 I’m homesick|我想家了 I’m homesick|我也想家 I’m homesick too|何處來 where do you come from|何時來 when will you come|何時 when|何日 what day|呢 well|也 too|了 done|月影 the moon’s shadow|愛你的 the one who loves you|我聽你的 I’ll do as you say|我也聽你的 I’ll do as you say too|睡了 asleep|老了 grown old|晚了 too late|久了 it’s been long|好了 all right now|娘 Mother|春來了 spring is here|夏來了 summer is here|秋來了 autumn is here|冬來了 winter is here|謝謝 thank you|你好 hello|火光 firelight|星光 starlight|一歲 a year older|歲歲如新 every year is like new|相思 longing|沒有 there’s none|是的 yes|是 yes|不 no|不是 no|我的年年 all my years|你的年年 all your years|嘛 well|吧 well|來得及嗎 is there still time|來得及 there’s still time|來不及 it’s too late|來不及了 it’s too late now|花謝 the flowers wither|花謝了 the flowers have withered|醒了 awake|夢醒 the dream ends|夢醒了 the dream is over|春去了 spring is gone|來時 on the way here|我呢 and me|你呢 and you|回來時 on the way back|這樣 like this|就像這樣 just like this|如此 like this|在 here|在嗎 are you there|還有 there’s more|不會 it won’t|不要 don’t|不能 I can’t|怎麼 how|為什麼 why|什麼 what|好 good|好嗎 all right`.split('|').map(e => [e.slice(0, e.indexOf(' ')), e.slice(e.indexOf(' ') + 1)]));
  const START = [...LEX.keys()].sort((a, b) => b.length - a.length);

  const cap = s => s && s[0].toUpperCase() + s.slice(1), single = m => (m.split(';')[1] || m.replace(/^(the|an?) /, '')).replace(/\+$/, ''), general = m => m.split(';')[0].replace(/\+$/, ''), many = m => /\+/.test(m.split(';')[0]);
  const plural = s => /(s|people|and .*)$/.test(s) ? s : s === 'person' ? 'people' : /child$/.test(s) ? s + 'ren' : /(ch|sh|x)$/.test(s) ? s + 'es' : /[^aeiou]y$/.test(s) ? s.slice(0, -1) + 'ies' : s + 's';
  const first = (v, change) => { const [a, ...b] = v.split(' '); return [change(a), ...b].join(' '); };
  const third = v => first(v, a => a === 'have' ? 'has' : a === 'am' ? 'is' : /^can/.test(a) ? a : /(ss|sh|ch|x|o)$/.test(a) ? a + 'es' : /[^aeiou]y$/.test(a) ? a.slice(0, -1) + 'ies' : a + 's');
  const doing = v => first(v, a => /[^e]e$/.test(a) ? a.slice(0, -1) + 'ing' : /^(get|let|forget)$/.test(a) ? a + 'ting' : a + 'ing');
  const owner = s => s + (/s$/.test(s) ? '’' : '’s');
  const an = s => s.replace(/\ba (?=[aeiou])/g, 'an ');

  function cut(line) {
    const out = [];
    for (let i = 0; i < line.length;) { const w = START.find(w => line.startsWith(w, i)) || line[i]; out.push({ w, ...(LEX.get(w) || (/[是有在如像似的了過著裏裡中上下前後間把和與及之以而於所為給]/.test(w) ? {} : { n: (WORDS.get(w) || '').replace(/^\.$/, '') })) }); i += w.length; }
    return out;
  }

  // Each reader below takes the words from place i and gives back what it read and where it stopped, or nothing.
  // A thing: { is: 'the moon', bare: 'moon', obj: 'me', who: 1, 2, 3 or 4 for many, end }
  const thing = (is, bare, end, who = 3) => ({ is: an(is), bare, obj: an(is), who, end });
  function noun(t, i) {
    const a = t[i]; if (!a) return;
    let end, is, bare, who = 3;
    if (a.a === 'the same' && t[i + 1] && t[i + 1].w === '的') { const b = noun(t, i + 2); if (b) return thing(`the same ${b.bare}`, `same ${b.bare}`, b.end, b.who); }
    if (a.a && a.a !== 'the same' && t[i + 1]) {   // white hair, the old song
      const b = noun(t, i + (t[i + 1].w === '的' ? 2 : 1));
      if (b && (t[i + 1].w === '的' || b.end === i + 2 && !t[i + 1].v)) return thing(/^the |^my /.test(b.is) || b.who === 4 ? 'the ' + a.a + ' ' + (b.who === 4 ? b.is.replace(/^the /, '') : b.bare) : a.a + ' ' + b.is.replace(/^an? /, ''), a.a + ' ' + b.bare, b.end, b.who);
    }
    if (!a.n) return;
    let head = '', base = single(a.n), times = 1;
    is = general(a.n); bare = single(a.n); who = many(a.n) ? 4 : 3; end = i + 1;
    // Two nouns side by side: spring flowers, the sound of the wind.
    while (t[end] && t[end].n && !(t[end].v && (end + 1 === t.length || /^[了過]$/.test(t[end + 1].w) || t[end + 1].p)) && !(t[end].a && end + 1 === t.length)) {
      const b = t[end], w = b.w;
      if (w === t[end - 1].w || /^聲音?$/.test(w) && /^聲音?$/.test(t[end - 1].w)) { is = bare = head + Array(++times).fill(base).join(' upon '); who = 3; }
      else if (/^(聲|音|聲音|響)$/.test(w)) { is = `the sound of ${is}`; bare = base = is.replace(/^the /, ''); head = ''; who = 3; }
      else if (w === '影') { is = `the shadow of ${is}`; bare = is.replace(/^the /, ''); who = 3; }
      else if (w === '兒' || w === '子') { is = `the little ${bare}`; bare = `little ${bare}`; who = 3; }
      else if (/ and | of /.test(is)) return thing(is, bare, end, who);
      else { head = bare + ' '; base = single(b.n); times = 1; is = `the ${bare} ${general(b.n).replace(/^(the|an?) /, '')}`; bare = `${bare} ${single(b.n)}`; who = many(b.n) ? 4 : 3; }
      end++;
    }
    return thing(is, bare, end, who);
  }
  function what(t, i, plain) {
    const a = t[i], b = t[i + 1]; if (!a) return;
    let got;
    if (a.p) {
      const [is, obj, my, mine] = a.p.split(','), who = { I: 1, he: 3, she: 3, who: 3 }[is] || 2, me = { is, bare: is, obj, who, my, person: true, end: i + 1 };
      if (b && b.w === '的') { const n = noun(t, i + 2) || what(t, i + 2, true); const own = n && (n.owned || t[i + 2].q && /^(every|two|three|four|seven|ten)\b/.test(n.is) ? n.is : n.bare); got = t[i + 2] && /^(年年|歲歲)$/.test(t[i + 2].w) ? thing(`all ${my} years`, `all ${my} years`, i + 3, 4) : n && n.owned ? { ...thing(`${mine}, ${own}`, `${mine}, ${own}`, n.end), owned: true } : n && !n.person ? thing(`${my} ${own}`, `${my} ${own}`, n.end, n.who) : { ...thing(mine, mine, i + 2), owned: true }; if (n && n.when) got = undefined; }
      else if (b && b.v && t[i + 2] && t[i + 2].w === '的') { const n = noun(t, i + 3), v = b.v.split(','); does = who === 3 ? third(v[0]) : v[0]; got = n ? thing(`the ${n.bare} ${is} ${does}`, `${n.bare} ${is} ${does}`, n.end, n.who) : thing(`what ${is} ${does}`, `what ${is} ${does}`, i + 3); }
      else if (b && /^(娘|家|心|手|名|名字|女兒|衣|聲|聲音|魂|髮|眼|歌聲|一生)$/.test(b.w)) got = thing(`${my} ${single(b.n)}`, `${my} ${single(b.n)}`, i + 2, many(b.n) ? 4 : 3);
      else got = me;
    } else if (a.q) {
      let j = i + 1; if (t[j] && /^[個朵片]$/.test(t[j].w) && t[j + 1]) j++;
      const day = t[j] && /^[天日]$/.test(t[j].w) && !(t[j + 1] && t[j + 1].n), n = day ? thing('the day', 'day', j + 1) : noun(t, j), rest = a.q;
      if (!n) { const alone = { 一點: 'a little', 一句: 'a line', 一聲: 'a sound', 一枝: 'a branch', 一字: 'a word', 一片: 'a petal', 一朵: 'a blossom', 一滴: 'a drop', 一: 'one', 什麼: 'what', 甚麼: 'what', 這: 'this', 那: 'that', 這個: 'this', 那個: 'that', 一個: 'one', 一杯: 'a cup' }[a.w]; return alone && thing(alone, alone, i + 1); }
      const more = /^(two|three|four|seven|ten|a hundred|three hundred|a thousand|ten thousand|thousands of|how many|so many)$/.test(rest);
      got = / of$/.test(rest) && more === false ? thing(`${rest} ${n.is.replace(/^(the|an?) /, '')}`, n.bare, n.end) : thing(`${rest} ${more ? plural(n.bare) : n.bare}`, more ? plural(n.bare) : n.bare, n.end, more ? 4 : 3);
    } else if (a.l && b && b.w === '的') { const n = what(t, i + 2, true); if (n) got = n.person ? thing(`${n.obj} ${a.l}`, `${n.obj} ${a.l}`, n.end, n.who) : thing(`the ${n.bare} ${a.l}`, `${n.bare} ${a.l}`, n.end, n.who); }
    else if (a.t && b && b.w === '的') { const n = noun(t, i + 2); if (n) got = /^(tonight|today|tomorrow|yesterday|this year|next year|last year|last night|that year)/.test(a.t) ? thing(`${a.t.split(',')[0]}’s ${n.bare}`, n.bare, n.end, n.who) : thing(`the ${n.bare} of ${a.t.split(',')[0].replace(/^in /, '')}`, n.bare, n.end, n.who); }
    else if (a.v && b && b.w === '的' && !a.n) { const n = noun(t, i + 2); if (n) got = thing(`the ${n.bare} that ${n.who === 4 ? a.v.split(',')[0] : third(a.v.split(',')[0])}`, n.bare, n.end, n.who); }
    else got = noun(t, i);
    if (!got) return;
    // The name of the moon; Mother’s hand.
    while (t[got.end] && t[got.end].w === '的' && !got.person && !got.owned) {
      const n = noun(t, got.end + 1); if (!n) break;
      const whose = /mother|sister|daughter|girl|child|cat|someone|no one|person|people/i.test(got.is);
      got = whose ? thing(`${got.is}’s ${n.bare}`, `${got.bare}’s ${n.bare}`, n.end, n.who) : thing(`the ${n.bare} of ${got.is}`, `${n.bare} of ${got.is}`, n.end, n.who);
    }
    if (!plain && t[got.end] && /^[和與及]$/.test(t[got.end].w)) { const n = what(t, got.end + 1); if (n) got = { ...thing(`${got.is} and ${n.is}`, `${got.bare} and ${n.bare}`, n.end, 4), obj: `${got.obj} and ${n.obj}` }; }
    return got;
  }
  // Where: in my dreams, on the branch, by the river.
  function where(t, i) {
    const a = t[i]; if (!a) return;
    if (a.l) return { is: a.l, end: i + 1 };
    if (a.p) { let j = i + 1; if (t[j] && t[j].w === '的') j++; if (t[j] && t[j].l && / (the|a) /.test(t[j].l)) return { is: t[j].l.replace(/ (the|a) /, ` ${a.p.split(',')[2]} `), end: j + 1 }; if (t[j] && t[j].l === 'in dreams') return { is: `in ${a.p.split(',')[2]} dreams`, end: j + 1 }; }
    const n = what(t, i, true), side = n && t[n.end] && { 裏: 'in', 裡: 'in', 中: 'in', 上: 'on', 下: 'under', 前: 'before', 後: 'after', 邊: 'beside', 間: 'among' }[t[n.end].w];
    return side && { is: `${side} ${n.obj}`, end: n.end + 1 };
  }

  const TELLS = /^(知道|知|記得|記|說|夢|夢見|問|忘|忘記|覺得|覺|怕|想起|想起來|聽說|告訴|信|見|看見)$/, WANTS = /^(想|要|想要|願|願意|欲|等|待)$/, WATCHES = /^(聽見|聽到|聽|聞|看|讓|看見|見)$/;
  const ME = { w: '我', p: 'I,~,my,mine' };   // stands in for whoever comes, wants or watches
  // Puts a sentence together: subject, small words, verb. `ask` turns it into a question.
  function build({ who, be, verb, past, will, no, before = [], after = [], rest = '', ask }) {
    const s = who ? who.is : '', w = who ? who.who : 0, tail = [rest, ...after].filter(Boolean).join(' ').replace(/ ,/g, ','), pre = before.filter(Boolean).join(' '), fit = (...a) => a.filter(Boolean).join(' ');
    const person = who && who.person && s !== 'who';
    if (be) {
      const am = past ? (w === 1 || w === 3 ? 'was' : 'were') : w === 1 ? 'am' : w === 3 ? 'is' : 'are';
      if (!who) return fit(no && 'not', pre, tail);
      if (will) return ask ? fit(will, s, no && 'not', 'be', pre, tail) : fit(person && will === 'will' && !no ? s + '’ll' : fit(s, no ? (will === 'will' ? 'won’t' : 'can’t') : will), pre, 'be', tail);
      if (ask && s !== 'who') return fit(am, s, no && 'not', pre, tail);
      return fit(person && !past ? s + { am: '’m', are: '’re', is: '’s' }[am] : fit(s, am), no && 'not', pre, tail);
    }
    const [now, was] = verb;
    if (will) {
      const shall = no ? (will === 'will' ? 'won’t' : will === 'can' ? 'can’t' : 'don’t ' + will) : will;
      if (ask && who) return will === 'dare to' ? fit('do', s, pre, will, now, tail) : fit(will, s, no && 'not', pre, now, tail);
      return fit(person && will === 'will' && !no ? s + '’ll' : fit(s, shall), pre, now, tail);
    }
    if (no) return ask && who ? fit(past ? 'didn’t' : w === 3 ? 'doesn’t' : 'don’t', s, pre, now, tail) : fit(s, pre === 'still' ? 'still' : '', past ? 'didn’t' : w === 3 ? 'doesn’t' : 'don’t', pre === 'still' ? '' : pre, now, tail);
    if (ask && who && s !== 'who') return fit(past ? 'did' : w === 3 ? 'does' : 'do', s, pre, now, tail);
    return fit(s, pre, past ? was : w === 3 ? third(now) : now, tail);
  }

  // A whole sentence from place i to the end, or nothing. `after` is for sentences inside others: "to" and "bare" leave the verb as it is.
  function sentence(t, i, ask, inside) {
    const s = { before: [], after: [], ask }, place = [], N = t.length; let j = i, a, got;
    const small = () => {
      for (; (a = t[j]); j++) {
        const next = t[j + 1];
        if (a.t && next && !(a.d && !a.t.includes(','))) { const [m, k] = a.t.split(','); if (k === 'f' && !s.will && inside !== 'when') s.will = 'will'; if (k === 'p') s.past = true; place.push(m); continue; }
        if (a.w === '好' && !(next && next.v) || a.w === '真' && !next || a.w === '早' && !(next && (next.v || next.d))) return;
        if (a.d !== undefined && !(a.w === '還' && next && next.w === '給')) { const [m, k] = a.d.split(','); if (/^(很|太|更|好|真|真的)$/.test(a.w) && next && next.a && !next.v) { place.unshift({ 很: 'very', 太: 'too', 更: 'even more', 好: 'so', 真: 'truly', 真的: 'truly' }[a.w]); s.how = place.shift(); continue; } if (/^[都皆]$/.test(a.w) && !(next && next.w === '是') && !(s.who && (s.who.who === 4 || /^(we|they)$/.test(s.who.is)))) continue; if (k[0] === '1') s.before.push(m); else s.after.push(s.after.includes(m) ? ', ' + m : m); if (k[1] === 'p') s.past = true; continue; }
        if (a.m && next) { s.will = a.m; continue; }
        if (a.x) { if (/^沒/.test(a.w) && !(next && (next.v || next.p || next.d))) return; s.no = true; if (a.w === '未') s.after.push('yet'); if (/^沒/.test(a.w)) s.past = true; if (a.w === '不會') s.will = 'will'; if (a.w === '不能') s.will = 'can'; if (/^(不曾|從未)$/.test(a.w)) { s.no = false; s.past = true; s.before.push('never'); } continue; }
        if (a.w === '還' && next && next.w === '給') return;
        if (/^[為給與和同從隨]$/.test(a.w)) {   // for you, with you
          const n = what(t, j + 1, true); if (!n || !t[n.end] || !(t[n.end].v || t[n.end].d) || a.w === '給' && WATCHES.test(t[n.end].w)) return;
          place.push(`${{ 為: 'for', 給: 'to', 與: 'with', 和: 'with', 同: 'with', 從: 'from', 隨: 'with' }[a.w]} ${n.obj}`); j = n.end - 1; continue;
        }
        if (a.w === '在') { const l = where(t, j + 1); if (l && t[l.end] && (t[l.end].v || t[l.end].d)) { place.push(l.is); j = l.end - 1; continue; } return; }
        const l = where(t, j); if (l && t[l.end] && !/^(的|有|是)$/.test(t[l.end].w) && (s.who || t[l.end].p || t[l.end].n || t[l.end].d || t[l.end].v)) { place.push(l.is); j = l.end - 1; continue; }
        return;
      }
    };
    // You’re in my heart; in the water, there’s the sky.
    const at = where(t, i);
    if (at && !inside) {
      let k = at.end; const extra = []; while (t[k] && t[k].d) extra.push(t[k++].d.split(',')[0]);
      const some = t[k] && t[k].w === '有人' && k === N - 1, n = t[k] && t[k].w === '有' && what(t, k + 1);
      if (some) return [ask ? 'is there' : 'there’s', ...extra, 'someone', at.is].filter(Boolean).join(' ');
      if (n && (n.end === N || n.end === N - 1 && t[N - 1].w === '了')) {
        const mine = at.is.replace(/^(in|on) (the heart|dreams|a dream)$/, (m, a, b) => `${a} ${n.is === 'I' ? 'your' : 'my'} ${b === 'the heart' ? 'heart' : 'dreams'}`);
        return n.person ? build({ who: n, be: true, before: extra.filter(e => e !== 'too'), after: extra.filter(e => e === 'too'), rest: mine, ask }) : ask ? `is there ${n.obj} ${mine}` : `${mine}, there’s ${[...extra, n.obj].join(' ')}`;
      }
    }
    small();
    const early = j; got = what(t, j);
    if (got && got.end === N && !inside && !s.no && !s.will && !place.length && s.before.length + s.after.length && !t[j].v) return [...s.before, got.obj, ...s.after].filter(Boolean).join(' ');
    if (got && got.end < N && !(t[j].v && !t[j].p && got.end === j + 1 && (t[j + 1].p || /^[了過著給]$/.test(t[j + 1].w)))) { s.who = got; j = got.end; small(); }
    if (inside && inside !== 'when' && !s.who) return;
    a = t[j];
    const done = () => { if (t[j] && /^[了過]$/.test(t[j].w) && j === N - 1) { if (s.be || s.will) s.after.push('now'); else if (/^(know|remember)$/.test(s.verb[0])) s.now = true; else s.past = !s.no; j++; } if (j < N) return;
      if (/^(to|bare)$/.test(inside)) s.past = s.now = false;
      if (s.rest === 'what' && s.verb && s.who && !inside) { s.rest = ''; s.ask = true; s.after.push(...place); return `what ${build(s)}`; }
      if (inside === 'when' && !s.who && s.verb && !s.will && !s.no) { s.past = false; s.verb = [doing(s.verb[0])]; }
      const lead = place.filter(p => early > i && !s.moved), end = place.slice(lead.length ? lead.length : 0);
      if (lead.length && !inside) { s.after.push(...end); return `${lead.join(', ')}, ${build(s)}`; }
      s.after.push(...place); return (s.now && !inside ? s.who ? 'now ' : 'now I ' : '') + build(s); };
    if (!a) {   // only a subject and a small word: me too
      if (s.who && !s.no && !s.will && !place.length && s.before.length + s.after.length) return [...s.before, s.who.obj, ...s.after].filter(Boolean).join(' ');
      return;
    }
    if (a.w === '是' && s.who && t[j + 1] && t[j + 1].v && t[j + 2] && t[j + 2].p) a = t[++j];   // I do love you
    if (a.w === '是' || /^(也是|都是|就是|不是)$/.test(a.w)) {
      const n = what(t, j + 1); s.be = true; if (!n) { if (!s.who || j < N - 1) return; if (s.after[0] === 'too') return `${s.who.obj} too`; j++; return done(); }
      if (!s.who) s.who = { is: 'it', who: 3, person: true }; s.rest = n.obj; j = n.end; return done();
    }
    if (a.w === '在') {
      const next = t[j + 1];
      if (next && next.v && !next.n && !next.l) { const v = next.v.split(','), n = what(t, j + 2); s.be = true; s.rest = n ? `${doing(v[0])} ${n.obj}` : doing(v[2] || v[0]); j = n ? n.end : j + 2; return done(); }
      const l = where(t, j + 1), n = !l && what(t, j + 1); s.be = true;
      if (l) { s.rest = l.is; j = l.end; } else if (n) { s.rest = n.is === 'home' ? 'home' : `in ${n.obj}`; j = n.end; } else { s.rest = 'here'; j++; }
      return done();
    }
    if (a.w === '有' || a.w === '沒有' || a.w === '無') {
      const none = a.w !== '有', n = what(t, j + 1); if (!n) return;
      const l = where(t, i);
      if (!s.who && l && l.end <= j && n.person) { place.length = 0; s.who = n; s.be = true; s.no = none; s.rest = l.is; }
      else if (!s.who) { s.who = { is: 'there', who: n.who === 4 ? 2 : 3, person: true }; s.be = true; s.rest = none ? `no ${n.bare}` : n.obj; }
      else { s.verb = ['have', 'had']; s.rest = none ? `no ${n.bare}` : n.obj; }
      j = n.end; return done();
    }
    if (/^(如|像|似)$/.test(a.w)) { const n = what(t, j + 1); if (!n) return; if (s.who) s.be = true; else s.be = true; s.rest = `like ${n.obj}`; j = n.end; return done(); }
    if (a.a && !(WANTS.test(a.w) && j < N - 1 && t[j + 1].w !== '的') && !(a.v && s.who && t[j + 1] && (t[j + 1].p || t[j + 1].n))) {
      if (!s.who && !(t[j + 1] && t[j + 1].w === '了') && !s.how && !s.no && !s.before.length && j > i) return;
      s.be = true; s.rest = `${s.how ? s.how + ' ' : ''}${a.a}`; j++; return done();
    }
    if (a.v === undefined || s.how) return;
    // I’m coming, rather than I come.
    if (a.w === '來' && j === N - 1 && s.who && s.who.who === 1 && !s.will && !s.no && !s.past && !inside) { s.be = true; s.rest = 'coming'; j++; return done(); }
    // The verb, and what it touches.
    const v = a.v.split(','); j++;
    while (t[j] && /^[了過著]$/.test(t[j].w) && t[j + 1] && /^[了過]$/.test(t[j + 1].w)) j++;
    if (t[j] && t[j].w === '了' && j === N - 1 && a.w === '去') { s.be = true; s.rest = 'gone'; j++; return done(); }
    if (t[j] && /^[了過]$/.test(t[j].w)) { if (j === N - 1) { s.verb = v.length > 2 && a.w !== '想' ? v.slice(2) : v; return done(); } s.past = !s.no; j++; } else if (t[j] && t[j].w === '著') j++;
    if (t[j] && t[j].w === '給' && !WANTS.test(a.w)) { const n = what(t, j + 1); if (n) { s.verb = a.w === '還' ? ['give it back', 'gave it back'] : v; s.rest = `to ${n.obj}`; j = n.end; return done(); } }
    if (j >= N) { s.verb = v.length > 2 ? v.slice(2) : v; return done(); }
    if (/^[來去]$/.test(a.w) && t[j].v && !t[j].n) { const own = sentence([ME, ...t.slice(j)], 0, false, 'to'); if (own) { s.verb = v; s.rest = 'to ' + own.slice(2); j = N; return done(); } }
    if (/^[教叫喚問]$/.test(a.w)) { const n = what(t, j), own = n && n.person && n.end < N && sentence([ME, ...t.slice(n.end)], 0, false, 'to'); if (own && !/^I’/.test(own)) { s.verb = v; s.rest = `${n.obj} to ${own.slice(2)}`; j = N; return done(); } }   // teach you to sing
    if (WANTS.test(a.w) && !(a.w === '等' || a.w === '待')) {   // want to come, want you to come
      const to = sentence(t, j, false, 'to'), self = t[j].v && !t[j].p && (!t[j].n || t[j + 1]) && sentence([ME, ...t.slice(j)], 0, false, 'to');
      if (self && !s.how) { s.verb = ['want', 'wanted']; s.rest = 'to ' + self.replace(/^I(’m|’ll)? /, (m, k) => k === '’m' ? 'be ' : ''); j = N; return done(); }
      const n = what(t, j); if (to && n && n.person && n.end < N) { const own = sentence([ME, ...t.slice(n.end)], 0, false, 'to'); if (own) { s.verb = ['want', 'wanted']; s.rest = `${n.obj} to ${own.replace(/^I(’m|’ll)? /, (m, k) => k === '’m' ? 'be ' : '')}`; j = N; return done(); } }
    }
    const n = what(t, j);
    if (n && (n.end === N || n.end === N - 1 && t[n.end].w === '了')) { s.verb = a.w === '說' && n.person ? ['speak of', 'spoke of'] : a.w === '來' && n.person ? ['come to', 'came to'] : a.w === '給' ? ['give', 'gave'] : v; s.rest = s.who && n.person && s.who.obj === n.obj ? { me: 'myself', you: 'yourself', him: 'himself', her: 'herself', us: 'ourselves', them: 'themselves' }[n.obj] || n.obj : n.obj; if (a.w === '給' && n.person) s.verb = ['give it to', 'gave it to']; j = n.end; return done(); }
    if (n && a.w === '帶' && n.end === N - 1 && t[N - 1].w === '來') { s.verb = v; s.rest = `${n.obj} here`; j = N; return done(); }
    if (n && a.w === '給' && n.person && n.end === N - 1 && WATCHES.test(t[n.end].w)) { const see = t[n.end].v.split(','); s.verb = ['let', 'let']; s.rest = `${n.obj} ${see[2] || see[0]}`; j = N; return done(); }
    if (n && a.w === '給' && n.person) { const g = what(t, n.end); if (g && g.end === N) { s.verb = v; s.rest = `${n.obj} ${g.obj}`; j = g.end; return done(); } }
    if (n && n.person && WATCHES.test(a.w)) { const own = sentence([ME, ...t.slice(n.end)], 0, false, 'bare'); if (own && !/^I(’|\b.*\b(too|now)$)/.test(own) && !/了$/.test(t[N - 1].w)) { s.verb = a.w === '看' ? ['watch', 'watched'] : v; s.rest = `${n.obj} ${a.w === '讓' ? own.slice(2) : own.slice(2).replace(/^come\b/, 'coming')}`; j = N; return done(); } }
    if (TELLS.test(a.w) || WATCHES.test(a.w)) { const that = sentence(t, j, false, 'that'); if (that) { s.verb = /^夢/.test(a.w) ? ['dream', 'dreamed'] : a.w === '聽' ? ['hear', 'heard'] : v; s.rest = that; s.past = s.past || /^夢/.test(a.w) && t[N - 1].w === '了' || undefined; j = N; return done(); } }
    if (n && t[n.end]) { const l = t[n.end].w === '在' ? where(t, n.end + 1) : where(t, n.end); if (l && l.end === N) { s.verb = v; s.rest = `${n.obj} ${l.is}`; j = N; return done(); } }
    const l = t[j].w === '在' ? where(t, j + 1) : where(t, j); if (l) { s.verb = v.length > 2 ? v.slice(2) : v; s.rest = l.is; j = l.end; return done(); }
  }

  // One stretch of words with no comma in it. Gives [English, how many pieces it fell into].
  const seen = new Map();
  function whole(words, ask) {
    const text = words.map(x => x.w).join(''); if (WHOLE.has(text)) return WHOLE.get(text);
    const last = words[words.length - 1], N = words.length;
    if (last.e !== undefined && N > 1) { const said = whole(words.slice(0, -1), ask || last.e === '?'); return said && (last.e === 'oh' ? `oh, ${said}` : said); }
    if (words[0].t && (N === 1 || N === 3 && words[1].w === '的' && last.w === '時候')) return words[0].t.split(',')[0];
    if (N === 1 && last.e) return last.e.replace(/^[.?]$/, '');
    if (N > 1 && (last.w === '時' || last.w === '時候')) { const s = sentence(words.slice(0, words[N - 2].w === '的' ? -2 : -1), 0, false, 'when'); if (s) return `when ${s}`; }
    if (words[0].t && N > 1 && words[1].w === '的') { const n = what(words, 0); if (n && n.end === N) return n.is; }
    if (words[0].c && N > 1) { const s = whole(words.slice(1), ask); if (s) return `${words[0].c} ${s}`; }
    if (N === 1 && last.c) return last.c;
    if (N === 1 && last.d) return last.d.split(',')[0];
    const n = what(words, 0); if (n && n.end === N) return n.obj;
    if (n && n.end === N - 1 && last.w === '了' && !words[0].v && !n.person) return `it’s ${n.is} now`;
    const l = where(words, 0); if (l && l.end >= N - 1 && (l.end === N || /^[的了]$/.test(last.w))) return l.end < N && last.w === '的' ? `the one ${l.is}` : l.is;
    if (last.w === '的' && n && n.end === N - 1 && !n.owned && !n.person) return / (you|I|we|they|he|she) /.test(n.is) || n.is === 'the same' ? n.is : owner(n.is);
    if (last.w === '的' && N === 2 && words[0].t) return owner(words[0].t.split(',')[0].replace(/^in /, ''));
    if (last.w === '的' && N === 2 && words[0].v && !words[0].a) return `the one that ${third(words[0].v.split(',')[2] || words[0].v.split(',')[0])}`;
    if (N === 1 && last.a) return last.a;
    if (N === 1 && last.v) return last.v.split(',')[2] || last.v.split(',')[0];
    return sentence(words, 0, ask) || (last.w === '的' && N > 1 && words[N - 2].w !== '的' ? whole(words.slice(0, -1), ask) : undefined);
  }
  function piece(text, ask) {
    const t = cut(text), N = t.length; if (!N) return ['', 0];
    const one = whole(t, ask); if (one) return [one, 1];
    // Otherwise the fewest pieces that each make sense.
    const best = [[0, []]];
    for (let j = 1; j <= N; j++) for (let i = 0; i < j; i++) {
      if (!best[i]) continue;
      const s = whole(t.slice(i, j), j === N && ask), alone = j - i === 1 && !s && !/^[的及]$/.test(t[i].w) ? WORDS.get(t[i].w) : '', cost = best[i][0] + (s ? 1 : 1.8);
      if ((s || j - i === 1) && (!best[j] || cost < best[j][0])) best[j] = [cost, [...best[i][1], s || (alone === '.' ? '' : alone) || '…']];   // a character with no English of its own still leaves a mark
    }
    const parts = best[N][1].filter(Boolean); return [parts.join(', '), best[N][0]];
  }
  // A line of hers as [English, pieces]. One piece for each part between commas means the line held together.
  const tell = line => {
    if (seen.has(line)) return seen.get(line);
    const parts = line.trim().match(/[^。，！？\s]+[。，！？\s]*/g) || [], told = parts.map(p => { const text = p.replace(/[。，！？\s]/g, ''), [s, n] = piece(text, /[？]|[嗎麼][。]?$/.test(p)); return [s.replace(/ ,/g, ',').replace(/, …/g, '…').replace(/(n’t\b[^,]*) too$/, '$1 either').replace(/^I think( too)?$/, (s, too = '') => /，/.test(p) ? s : 'I miss it' + too) + (/，|^[^。！？]*\s$/.test(p) ? ',' : /[？]|[嗎麼]。?$/.test(p) ? '?' : /！/.test(p) ? '!' : /。/.test(p) ? '.' : ''), n]; });
    const out = [told.map(([s], i) => i && /,$/.test(told[i - 1][0]) ? s : cap(s)).join(' '), told.reduce((a, [, n]) => a + n - 1, 0)]; seen.set(line, out); return out;
  };
  tell.cut = line => cut(line).map(x => x.w);
  return tell;
})();
const english = line => say(line)[0], broken = line => say(line)[1];   // how many extra pieces a line fell into; none if it holds together
const MARKS = '。，！？';
const block = (b, i) => { const w = document.createElement('span'); w.className = 'w'; for (const [tag, text] of [['b', b], ['i', i]]) if (text) { const e = document.createElement(tag); e.textContent = text; if (tag === 'b') e.lang = 'zh-Hant'; w.append(e); } return w; };
// One line of hers for the page: her words, each in a .w of its own, then the English sentence across the whole width in .w.en.
function glossed(line, told = true) {
  const words = [];
  for (const w of say.cut(line.trim())) if (MARKS.includes(w) && words.length) words[words.length - 1] += w; else if (w.trim()) words.push(w);
  const under = block('', told && english(line) || '\u00a0'); under.classList.add('en');
  return [...words.map(w => block(w)), under];
}
// A single character over its meaning.
const crib = c => block(c, (WORDS.get(c) || '').replace(/^\.$/, '') || '\u00a0');
// The other way round: what a visitor typed, in her words. Whole phrases first, then word by word. Empty when she never learned it.
const herWord = (() => {
  const known = new Map(), plain = s => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z ]/g, ' ').replace(/^ *(the|a|an) +/, '').replace(/ +/g, ' ').trim();
  for (const [word, means] of [...WORDS].sort((a, b) => a[0].length - b[0].length)) { const m = plain(means); if (m && !known.has(m)) known.set(m, word); }
  for (const [m, word] of Object.entries({ name: '名字', sun: '日', mom: '娘', mum: '娘', mommy: '娘', girl: '女', baby: '兒', kid: '童', i: '我', me: '我', hi: '你好', happy: '喜', sad: '淚', kitty: '貓', kitten: '貓', eyes: '眼', hands: '手', music: '樂曲', poetry: '詩', poet: '詩人', ship: '舟', money: '金', leaves: '落葉', are: '是', am: '是', and: '和', tears: '淚', stars: '星', robe: '衣' })) known.set(m, word);
  // Simplified characters and the traditional ones she knows, in pairs, and everyday words with one of hers that means the same.
  const hers = new Map('来來个個们們债債价價儿兒两兩别別问問唤喚吗嗎尘塵够夠梦夢学學写寫将將寻尋带帶几幾后後从從复復爱愛忆憶怀懷恋戀戏戲换換于於时時会會乐樂样樣树樹桥橋欢歡岁歲归歸没沒泪淚满滿汉漢为為无無烟煙灯燈犹猶当當盏盞尽盡红紅纸紙终終给給丝絲经經总總绣繡闻聞声聲听聽与與旧舊华華万萬叶葉蓝藍处處萤螢见見亲親觉覺记記许許诉訴诗詩话話说說谁誰谢謝识識让讓猫貓买買卖賣轻輕轮輪这這过過远遠迟遲还還边邊铃鈴长長门門开開间間随隨双雙离離云雲响響页頁头頭愿願风風飞飛余餘发髮么麼黄黃点點'.match(/../gu).map(p => [...p]));
  for (const [w, list] of Object.entries({ 娘: '媽 媽媽 妈 妈妈 母親 母亲 媽咪 妈咪 母', 日: '太陽 太阳 陽光 阳光', 知音: '朋友', 江: '海 大海 海洋 河 湖', 星: '星星', 樂: '快樂 快乐 開心 开心 幸福', 夢: '夢想 梦想 做夢 做梦', 貓: '貓咪 猫咪 小貓 小猫', 寂: '寂寞 孤獨 孤独', 兒: '寶貝 宝贝 孩子 寶寶 宝宝', 淚: '哭', 妹: '妹妹', 姐: '姐姐', 晚: '晚安', 早: '早安', 樂曲: '音樂 音乐' })) for (const v of list.split(' ')) hers.set(v, w);
  const find = w => known.get(w) || known.get(w.replace(/s$/, '')) || known.get(w.replace(/ing$/, '')) || known.get(w.replace(/ing$/, 'e')) || '';
  return text => {
    const said = text.replace(/[\s。，！？!?,.]/g, ''), typed = hers.get(said) || [...said].map(c => WORDS.has(c) ? c : hers.get(c) || c).join('');
    if (typed && [...typed].every(c => WORDS.has(c))) return typed.length < 9 ? typed : '';
    const whole = plain(text), parts = whole.split(' ').map(find);
    return find(whole) || (parts.every(Boolean) && parts.join('').length < 9 ? parts.join('') : '');
  };
})();
// For a word she never learned: the nearest one she has. Returns [her word, its English], and a true at the end when nothing was near.
const nearWord = (() => {
  const near = {
    flower: 'rose tulip daisy lily sunflower garden bouquet orchid cactus marijuana lavender violet daffodil iris jasmine blossom spring plant bee',
    tree: 'forest wood pine oak jungle bush maple bamboo park nature', river: 'ocean sea lake beach fish whale dolphin shark swim boat sail pool wave island',
    wine: 'beer drink coffee tea vodka whiskey juice milk soda party bar thirsty', pear: 'pizza food burger taco sushi pasta cake cookie bread rice noodles cheese chicken soup fruit apple banana orange lemon strawberry blueberry chocolate candy hungry eat breakfast lunch dinner pancake potato bakery butter salt pepper sugar garlic onion carrot broccoli tomato lettuce spinach mushroom egg bacon sandwich steak donut pie avocado mango grape cherry watermelon vegetable meat snack ramen kebab burrito cereal',
    cat: 'dog puppy animal pet rabbit hamster fox wolf bear lion tiger horse cow pig mouse monkey elephant snake frog turtle penguin goat sheep zoo deer panda koala squirrel raccoon kangaroo giraffe zebra gorilla dinosaurs', fly: 'bird plane airplane eagle dragon rocket superman butterfly owl crow',
    word: 'code computer kubernetes program programming software python javascript robot ai gpt chatgpt openai claude internet phone data algorithm machine model app website gpu server linux windows python laptop keyboard science chemistry biology quantum technology tech engineer engineering hacker cyber nvidia book story language english chinese alphabet', number: 'prime primes math maths digit zero algebra count calculator',
    love: 'crush kiss boyfriend girlfriend valentine marriage wedding wife husband romance sex hug darling', mother: 'family father dad daddy papa parent parents grandma grandmother grandpa granny nana aunt uncle', 'kindred spirit': 'friend friends bestie buddy bro roommate',
    dream: 'hope future sleepy nap bed magic imagine wonder unicorn fairy fantasy lsd drugs illusion hallucination', night: 'dark darkness black midnight ghost vampire halloween scary', star: 'moonshot sparkle glitter comet',
    winter: 'ice christmas santa holiday freeze snowman ski snowboard snowboarding skiing igloo', fire: 'war anger angry hot burn explosion bomb hell sword gun fight battle soldier army tank bullet weapon nuclear atomic violence stove oven grill barbecue lava match', tears: 'cry depressed depression lonely loneliness pain hurt sorrow grief sick anxiety', end: 'death die dead dying kill goodbye grave funeral',
    road: 'car truck bike bus train travel trip journey run running street city town map traffic', learn: 'school college university berkeley student teacher exam homework study class', home: 'house room apartment kitchen building castle furniture chair table sofa couch microwave toothbrush bathroom hotel hammer tool',
    song: 'guitar piano violin drum band rap jazz concert dance taylor swift beyonce singer rock trumpet saxophone flute cello hiphop kpop bts radio spotify podcast karaoke', gold: 'cash rich dollar elon billionaire millionaire landlord oil dollars bitcoin crypto stock job work business boss salary', play: 'game games football soccer basketball baseball hockey volleyball minecraft pokemon mario nintendo playstation xbox roblox theater theatre circus fortnite chess sport sports tennis movie film tv television netflix youtube actor drama ballet opera hunting poker casino', jade: 'diamond jewel ring crystal gem emerald',
    sky: 'air weather sunset sunrise sunshine sunny rainbow balloon cloudy', rain: 'storm thunder lightning umbrella puddle shower bath toilet soap shampoo wet flood', people: 'world society human humans humanity country america government politics president nation democracy capitalism communism socialism election vote obama trump biden police economy economics immigration immigrant refugee protest revolution instagram tiktok twitter facebook reddit linkedin', time: 'clock hour minute second history past', laugh: 'funny joke lol fun smile comedy haha', soul: 'life spirit alive consciousness mind brain philosophy truth freedom free',
    paper: 'essay thesis document resume report article newspaper magazine notebook homework', letter: 'email mail message post tweet text news blog dm note stamp envelope', write: 'author writer novel pen pencil keyboard typing draft',
    shadow: 'thief spy ninja secret mystery stranger burglar robber crime criminal murder killer villain evil devil demon monster zombie witch curse alien', silent: 'quiet silence peace peaceful calm meditation zen library shy introvert mute', bell: 'alarm temple monk priest',
    boat: 'yacht pirate captain sailor titanic navy canoe ferry', robe: 'dress clothes shirt pants shoes shoe hat jacket coat fashion skirt suit jeans sweater socks uniform', silk: 'fabric cotton wool scarf blanket curtain carpet pillow', lamp: 'candle lantern torch electricity electric lightbulb', smoke: 'cigarette weed cannabis vape fog mist cigar pollution',
    beauty: 'sculpture statue beautiful pretty gorgeous art painting artist makeup aesthetic cute handsome sexy elegant museum', hand: 'finger arm touch hold fist glove', eye: 'glasses vision sight camera photo photography picture', face: 'mirror selfie nose mouth lips skin mask beard teeth', body: 'dentist tooth bone skeleton doctor nurse hospital medicine health gym muscle blood surgery cancer therapy exercise yoga', heart: 'emotion courage brave passion heartbeat kindness kind loyalty',
    ask: 'question interview quiz curious curiosity', answer: 'solution reply response result', joy: 'excited celebrate celebration congratulations cheerful', fear: 'afraid terrified panic nervous worry worried stress stressed spider nightmare', debt: 'loan mortgage tax bank rent bill poor broke credit poverty', buy: 'shop shopping store mall market amazon gift present', mountain: 'hill cliff volcano stone everest climb hike valley canyon cave desert',
    window: 'glass view screen', door: 'gate lock key exit entrance escape', cup: 'mug bowl plate bottle spoon', cold: 'freezing chilly fridge refrigerator freezer arctic antarctica alaska siberia', summer: 'vacation surf surfing camp camping tropical hawaii', autumn: 'october november september thanksgiving', color: 'purple pink paint colour crayon', child: 'toddler infant son boy childhood kindergarten toy doll', dear: 'sweetheart honey babe sweetie', sister: 'brother sibling cousin twin',
    remember: 'memory nostalgia memorial', 'long ago': 'dinosaur ancient egypt rome pyramid medieval knight king queen prince princess emperor tradition fossil', far: 'china japan tokyo korea france paris london england europe africa asia india mexico italy germany brazil australia canada russia ukraine spain california texas york chicago distance', day: 'deadline monday tuesday wednesday thursday friday saturday sunday weekend week calendar schedule', wind: 'tornado hurricane breeze kite fan entropy chaos', seek: 'search google explore explorer adventure detective lost treasure',
    promise: 'contract oath trust vow law lawyer judge court legal illegal justice', broken: 'crash bug error fail failure divorce ex heartbreak betrayal regret', empty: 'nothing null void bored boring boredom nihilism', forever: 'eternity eternal infinity infinite immortal immortality', self: 'ego identity myself individual', sleep: 'insomnia tired rest exhausted lazy', walk: 'leg foot feet marathon stroll', wheel: 'bicycle motorcycle skateboard circle', thank: 'grateful gratitude gratefulness please', wake: 'awake awakening', new: 'fresh modern startup innovation birth', grass: 'field meadow farm farmer lawn golf cowboy tractor hay wheat corn ant', fall: 'gravity drop newton', stay: 'suicide suicidal', heaven: 'god universe space planet galaxy earth angel church jesus religion prayer allah buddha astronaut nasa physics science',
  };
  const chosen = { heaven: '天', people: '人', soul: '魂', number: '一', word: '字', tears: '淚', 'kindred spirit': '知音', time: '時', play: '戲', learn: '學', end: '終' };
  const map = new Map(); for (const [english_, list] of Object.entries(near)) for (const w of list.split(' ')) map.set(w, english_);
  const look = w => [w, w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ies$/, 'y'), w.replace(/(ed|ing|er|ly)$/, ''), w.replace(/(d|r)$/, ''), w.replace(/ing$/, 'e')].map(v => map.get(v)).find(Boolean);
  const nearly = { 貓: '狗 小狗 熊貓 兔 虎 馬 猪 牛 羊 動物 动物', 娘: '爸 爸爸 父親 父亲 父 奶奶 爺爺 爷爷 家人', 花: '玫瑰 蘭 菊 櫻', 蝶: '鳥 鸟 小鳥 小鸟 蜂', 水: '魚 鱼 游泳', 酒: '茶 咖啡 飯 饭 吃 喝', 終: '死 死亡', 字: '電腦 电脑 手機 手机 程式 程序 人工智能 人工智慧 機器人 机器人 書 书', 火: '戰爭 战争 太熱 热 熱', 金: '錢 钱', 女: '姑娘 女孩 女人', 人: '男 男人 中國 中国 台灣 台湾 美國 美国', 樹: '森林 林' };
  const map2 = new Map(Object.entries(nearly).flatMap(([w, list]) => list.split(' ').filter(Boolean).map(v => [v, w])));
  return text => {
    // Chinese she never learned: a word near it, or the first character of it that she knows.
    const own = text.replace(/\s/g, ''), mine = map2.get(own) || [...own].map(c => herWord(c)).find(w => w && !/[a-z]/i.test(own));
    if (mine) return [mine, WORDS.get(mine)];
    const parts = text.toLowerCase().replace(/[^a-z ]/g, ' ').split(' ').filter(w => w && !/^(the|an?|my|your|i|me|you|is|are|am|to|of|and|in|on|it|for|with)$/.test(w));
    for (const w of parts) { const known = herWord(w); if (known) return [known, w]; }
    for (const w of parts) { const e = look(w); if (e) return [chosen[e] || herWord(e), e === 'number' ? 'one' : e === 'heaven' ? 'sky' : e]; }
    const any = [['夢', 'dream'], ['風', 'wind'], ['心', 'heart'], ['月', 'moon'], ['雨', 'rain']];
    return [...any[[...text].reduce((a, c) => a + c.codePointAt(0), 0) % any.length], true];
  };
})();
if (typeof module !== 'undefined') module.exports = { WORDS, say, english, broken, herWord, nearWord };
