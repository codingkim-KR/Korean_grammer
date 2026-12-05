// replace: 밑줄 친 단어를 대체할 수 없는 것 모두 고르기. [문장, 대체어, 가능(1)/불가(0), 해설]
// box: 네모 안 문맥에 맞는 낱말. {A|B} 순서대로 a의 답
// groups: 같은 뜻 단어로만 구성되지 않은 묶음 모두 고르기. [묶음, 같음(1)/아님(0), 해설]
// synrows: 단어-유의어(m:syn) / 반의어(m:ant) 세 쌍이 모두 바른 행 고르기
// prefix / deriv / spell / cross
module.exports = [
{t:"replace", r:[
 ["The scientist tried to *discern* a pattern in the data.","detect",1,"discern = 식별하다."],
 ["The company decided to *postpone* the launch of the product.","advance",0,"postpone(연기하다) ↔ advance(앞당기다)."],
 ["His *arrogant* attitude annoyed his coworkers.","haughty",1,"arrogant = haughty(거만한)."],
 ["Food prices *soared* after the long drought.","plunged",0,"soar(치솟다) ↔ plunge(급락하다)."]]},
{t:"replace", r:[
 ["His *keen* interest in science led him to become a doctor.","sharp",0,"keen interest의 keen은 ‘강한, 열망하는(eager)’. sharp(예리한)는 다른 뜻이라 어색하다."],
 ["The *prudent* investor avoided risky stocks.","cautious",1,"prudent = cautious(신중한)."],
 ["She *discarded* the old letters she had kept for years.","threw away",1,"discard = throw away(버리다)."],
 ["His *petty* complaints annoyed everyone in the office.","significant",0,"petty(사소한) ↔ significant."]]},
{t:"replace", r:[
 ["The firefighters managed to *extinguish* the fire before dawn.","put out",1,"extinguish = put out(불을 끄다)."],
 ["The bad news *dampened* our enthusiasm for the trip.","moistened",0,"여기서 dampen은 ‘기를 꺾다’. moisten(축이다)은 다른 뜻이다."],
 ["The judge *dismissed* the case for lack of evidence.","fired",0,"여기서 dismiss는 ‘(소송을) 기각하다’. fire(해고하다)는 다른 뜻이다."],
 ["His *thorough* research impressed the professor.","meticulous",1,"thorough = meticulous(철저한, 꼼꼼한)."]]},
{t:"replace", r:[
 ["A *fair* number of students failed the test.","just",0,"여기서 fair는 ‘상당한’. just(공정한)는 다른 뜻이다."],
 ["The country's *sovereignty* over the region was threatened.","authority",1,"sovereignty = 주권, 통치권(supreme authority)."],
 ["The extreme heat made the plants *wither*.","flourish",0,"wither(시들다) ↔ flourish(번성하다)."],
 ["The meeting will *commence* at nine o'clock.","begin",1,"commence = begin."]]},
{t:"replace", r:[
 ["The two leaders reached an *amicable* agreement.","friendly",1,"amicable = 우호적인."],
 ["The *myriad* stars filled the night sky.","countless",1,"myriad = 무수한."],
 ["The economy has been *sluggish* this year.","brisk",0,"sluggish(부진한) ↔ brisk(활발한)."],
 ["The rules are too *rigid* to allow any exceptions.","flexible",0,"rigid(엄격한) ↔ flexible."]]},
{t:"replace", r:[
 ["The government promised to *further* the peace process.","hinder",0,"further(촉진하다) ↔ hinder."],
 ["The man was *acquitted* of all charges.","convicted",0,"acquit(무죄를 선고하다) ↔ convict."],
 ["The *luminous* dial is easy to read in the dark.","glowing",1,"luminous = 빛나는, 야광의."],
 ["The sudden noise *bewildered* the puppy.","confused",1,"bewilder = 당황하게 하다."]]},
{t:"replace", r:[
 ["The *salient* points were highlighted in red.","prominent",1,"salient = 두드러진."],
 ["All their efforts to rescue the ship proved *futile*.","fertile",0,"futile(헛된)과 fertile(비옥한)은 철자만 비슷하다."],
 ["The donor wished to remain *anonymous*.","famous",0,"anonymous(익명의)와 famous는 반대 방향이다."],
 ["The pain began to *subside* after an hour.","abate",1,"subside = abate(가라앉다)."]]},
{t:"replace", r:[
 ["The *vivacious* hostess entertained the guests all evening.","lively",1,"vivacious = 쾌활한."],
 ["Bad weather *hampered* the rescue efforts.","facilitated",0,"hamper(방해하다) ↔ facilitate."],
 ["The dictator *banished* his critics from the country.","exiled",1,"banish = 추방하다."],
 ["The professor's explanation was too *obscure* for the students.","clear",0,"obscure(모호한) ↔ clear."]]},
{t:"replace", r:[
 ["The sudden storm *drenched* the hikers.","soaked",1,"drench = soak(흠뻑 적시다)."],
 ["The *daunting* task made us hesitate.","easy",0,"daunting(기죽게 하는, 벅찬)과 easy는 반대다."],
 ["The report put *undue* emphasis on costs.","appropriate",0,"undue(지나친) ↔ appropriate(적절한)."],
 ["She *complimented* him on his speech.","praised",1,"compliment = praise(칭찬하다)."]]},
{t:"replace", r:[
 ["The *obstinate* child refused to eat his vegetables.","stubborn",1,"obstinate = stubborn."],
 ["The company finally went *insolvent*.","bankrupt",1,"insolvent = 파산한."],
 ["Critics condemned the *indiscriminate* use of force.","selective",0,"indiscriminate(무차별적인) ↔ selective."],
 ["The *dismal* weather ruined our vacation.","cheerful",0,"dismal(음울한) ↔ cheerful."]]},
{t:"replace", r:[
 ["The *gist* of his speech was quite simple.","essence",1,"gist = 요지."],
 ["Scientists warn that the *dormant* volcano may erupt again.","active",0,"dormant(휴면의) ↔ active."],
 ["She gently *soothed* the crying baby.","calmed",1,"soothe = 달래다."],
 ["He felt nothing but *contempt* for the liar.","admiration",0,"contempt(경멸) ↔ admiration."]]},
{t:"replace", r:[
 ["The committee ignored the *peripheral* issues.","minor",1,"peripheral = 지엽적인."],
 ["The *inept* manager made one mistake after another.","competent",0,"inept(서투른) ↔ competent."],
 ["She *reiterated* her main point at the end.","repeated",1,"reiterate = 되풀이하다."],
 ["The *stagnant* water in the pond smelled terrible.","flowing",0,"stagnant(고인) ↔ flowing."]]},
{t:"replace", r:[
 ["The two paths *diverge* at the old oak tree.","separate",1,"diverge = 갈라지다."],
 ["Don't become *complacent* just because you won once.","smug",1,"complacent = 자기만족의(smug)."],
 ["He grew tired of the *mundane* details of office life.","extraordinary",0,"mundane(평범한) ↔ extraordinary."],
 ["The police *dispersed* the angry crowd.","gathered",0,"disperse(해산시키다) ↔ gather."]]},
{t:"replace", r:[
 ["Everyone was shocked by the *blatant* lie.","flagrant",1,"blatant = flagrant(노골적인)."],
 ["The team had to *forfeit* the match after breaking the rules.","win",0,"forfeit(몰수당하다, 상실하다)는 win과 반대다."],
 ["He *staggered* home after the long, tiring walk.","tottered",1,"stagger = totter(비틀거리다)."],
 ["Her *ingenious* invention saved hours of work.","ingenuous",0,"ingenious(기발한)와 ingenuous(순진한)는 철자 함정이다."]]},
{t:"replace", r:[
 ["The new law may *infringe* on our freedom of speech.","enforce",0,"infringe on(침해하다)은 encroach on과 같다. enforce(시행하다)는 다른 뜻이다."],
 ["Her efforts to fix the old car were *futile*.","useless",1,"futile = 헛된."],
 ["Investors are nervous about the *volatile* market.","stable",0,"volatile(변덕스러운) ↔ stable."],
 ["Nothing can *preclude* us from trying again.","prevent",1,"preclude = 막다, 불가능하게 하다."]]},
{t:"replace", r:[
 ["Our *meddling* neighbor always comments on our business.","interfering",1,"meddle = 간섭하다."],
 ["The political *turmoil* lasted for several weeks.","tranquility",0,"turmoil(혼란) ↔ tranquility."],
 ["The people *lamented* the death of their beloved king.","celebrated",0,"lament(애도하다) ↔ celebrate."],
 ["Vandals *defaced* the monument with graffiti.","damaged",1,"deface = 외관을 손상하다."]]},

{t:"box", s:"Many companies have decided to {adopt|adapt} a four-day work week, and most employees have managed to {adopt|adapt} to the new schedule. The CEO {complimented|complemented} the staff on their flexibility.", a:["adopt","adapt","complimented"], e:"adopt = 채택하다 / adapt to = ~에 적응하다 / compliment = 칭찬하다(complement = 보완하다)."},
{t:"box", s:"The new glass wing {complements|compliments} the old museum building beautifully. The interviewer's questions were designed to {elicit|illicit} honest answers. Most cats are {averse|adverse} to getting wet.", a:["complements","elicit","averse"], e:"complement = 보완하다 / elicit = 이끌어내다(illicit = 불법의) / averse to = ~을 싫어하는(adverse = 불리한)."},
{t:"box", s:"In most storms, lightning {precedes|proceeds} thunder. After his visa expired, he was {deported|departed} to his home country. The researchers {disproved|disapproved} the old theory with new data.", a:["precedes","deported","disproved"], e:"precede = ~에 앞서다 / deport = 강제 추방하다 / disprove = 반증하다(disapprove = 반대하다)."},
{t:"box", s:"The hotel staff were very {considerate|considerable}, always thinking of the guests' needs. A {considerate|considerable} amount of money was spent on the project. Tom and Jane won the gold and silver medals, {respectively|respectfully}.", a:["considerate","considerable","respectively"], e:"considerate = 사려 깊은 / considerable = 상당한 / respectively = 각각."},
{t:"box", s:"The disease {afflicted|inflicted} thousands of people last year. The storm {afflicted|inflicted} serious damage on the coastal villages. You should {insure|ensure} your house against fire.", a:["afflicted","inflicted","insure"], e:"afflict + 사람 = 괴롭히다 / inflict + 피해 + on = 가하다 / insure ~ against = ~에 대비해 보험을 들다."},
{t:"box", s:"This old letter is so faded that it is almost {illegible|eligible}. Happiness can be an {elusive|illusive} goal. The wolves hunted their {prey|pray} at night.", a:["illegible","elusive","prey"], e:"illegible = 읽기 어려운(eligible = 자격 있는) / elusive = 찾기 힘든 / prey = 먹이."},
{t:"box", s:"Sandpaper has a {coarse|course} surface. The tailor offered to {alter|altar} the wedding dress. In spring, farmers {sow|sew} seeds in their fields.", a:["coarse","alter","sow"], e:"coarse = 거친 / alter = 바꾸다 / sow = 씨를 뿌리다."},
{t:"box", s:"A {horde|hoard} of tourists crowded into the square. Please wait in the {queue|cue} until your number is called. The {immoral|immortal} behavior of the official shocked the public.", a:["horde","queue","immoral"], e:"horde = 무리(hoard = 저장, 비축) / queue = 줄 / immoral = 부도덕한(immortal = 불멸의)."},
{t:"box", s:"The {obscure|obscene} poet became famous only after his death. Her {obstinate|obsolete} refusal to listen made the problem worse. The film was banned for its {obscene|obscure} language.", a:["obscure","obstinate","obscene"], e:"obscure = 무명의, 모호한 / obstinate = 완고한 / obscene = 외설적인."},
{t:"box", s:"The police used tear gas to {disperse|dispense} the protesters. The machine in the lobby {disperses|dispenses} cold drinks. The scent of the perfume slowly {diffused|defused} through the room.", a:["disperse","dispenses","diffused"], e:"disperse = 해산시키다 / dispense = 나누어 주다 / diffuse = 퍼지다(defuse = 진정시키다, 뇌관을 제거하다)."},
{t:"box", s:"Without water, the leaves {wither|whither} and fall. Tourists {wandered|wondered} through the narrow streets for hours. The small company managed to {weather|whether} the economic crisis.", a:["wither","wandered","weather"], e:"wither = 시들다 / wander = 돌아다니다 / weather = 견디다."},
{t:"box", s:"The {affluent|effluent} neighborhood is full of large houses. Factories must not discharge untreated {affluent|effluent} into rivers. The road begins to {descend|decent} steeply after the bridge.", a:["affluent","effluent","descend"], e:"affluent = 부유한 / effluent = 폐수 / descend = 내려가다."},
{t:"box", s:"His {conscience|conscious} would not let him tell a lie. She made a {conscience|conscious} effort to speak more slowly. Heavy {precipitation|perspiration} is expected this weekend, so bring an umbrella.", a:["conscience","conscious","precipitation"], e:"conscience = 양심 / conscious = 의식적인 / precipitation = 강수(perspiration = 땀)."},
{t:"box", s:"Some glands {secrete|secret} a sticky substance. During her {tenure|tenor} as principal, the school doubled in size. Bees {pollinate|populate} flowers as they collect nectar.", a:["secrete","tenure","pollinate"], e:"secrete = 분비하다 / tenure = 재직 기간 / pollinate = 수분하다."},

{t:"groups", g:[["anguish, agony, torment",1,""],["scarce, scanty, ample",0,"ample(충분한)은 나머지(부족한)와 반대."],["adorn, decorate, embellish",1,""],["foster, nurture, hinder",0,"hinder(방해하다)만 다르다."],["thorough, meticulous, exhaustive",1,""],["conceal, hide, uncover",0,"uncover(밝혀내다)만 반대."],["ponder, contemplate, meditate",1,""],["ardent, passionate, fervent",1,""]]},
{t:"groups", g:[["turmoil, chaos, tranquility",0,"tranquility(평온)만 반대."],["obsolete, outdated, antiquated",1,""],["take off, remove, land",0,"take off는 ‘벗다’와 ‘이륙하다’ 뜻이 있지만 land(착륙하다)는 반대다."],["set back, delay, advance",0,"advance(앞당기다)만 반대."],["meddle, interfere, intrude",1,""],["assail, attack, assault",1,""],["reiterate, repeat, restate",1,""],["give off, emit, absorb",0,"absorb(흡수하다)만 반대."]]},
{t:"groups", g:[["lay off, dismiss, hire",0,"hire(고용하다)만 반대."],["count on, rely on, depend on",1,""],["go over, review, examine",1,""],["come about, happen, occur",1,""],["bail out, rescue, abandon",0,"abandon(버리다)만 다르다."],["turn out, prove, produce",0,"turn out은 ‘~로 판명되다’와 ‘생산하다’ 뜻이 있지만 prove와 produce는 서로 다른 뜻이다."],["pitch in, contribute, help out",1,""],["stand out, be conspicuous, be prominent",1,""]]},
{t:"groups", g:[["sluggish, lethargic, inactive",1,""],["amicable, friendly, hostile",0,"hostile(적대적인)만 반대."],["myriad, countless, innumerable",1,""],["rigid, inflexible, stiff",1,""],["absurd, ridiculous, sensible",0,"sensible(분별 있는)만 반대."],["delicate, fragile, robust",0,"robust(튼튼한)만 반대."],["obedient, compliant, docile",1,""],["striking, remarkable, noticeable",1,""]]},
{t:"groups", g:[["infringe, violate, breach",1,""],["futile, fruitless, fertile",0,"fertile(비옥한)은 철자만 비슷하다."],["banish, exile, expel",1,""],["salient, prominent, silent",0,"silent는 철자 함정."],["commence, begin, initiate",1,""],["subside, abate, intensify",0,"intensify(심해지다)만 반대."],["volatile, unstable, unpredictable",1,""],["hereditary, inherited, genetic",1,""]]},
{t:"groups", g:[["issue, publish, problem",0,"issue에 두 뜻이 있지만 publish와 problem은 서로 다른 뜻이다."],["settle, resolve, reside",0,"settle에 ‘해결하다/정착하다’가 있지만 resolve와 reside는 서로 다른 뜻이다."],["weather, endure, withstand",1,""],["dismiss, disregard, reject",1,""],["further, advance, promote",1,""],["harbor, shelter, port",0,"harbor의 ‘숨겨주다(shelter)’와 ‘항구(port)’는 서로 다른 뜻이다."],["command, order, mastery",0,"command의 ‘명령(order)’과 ‘구사력(mastery)’은 서로 다른 뜻이다."],["sheer, utter, complete",1,""]]},
{t:"groups", g:[["hamper, hinder, impede",1,""],["wane, wax, decline",0,"wax(커지다)만 반대."],["wither, shrivel, wilt",1,""],["lofty, towering, lowly",0,"lowly(낮은)만 반대."],["consolidate, strengthen, reinforce",1,""],["opaque, transparent, clear",0,"opaque(불투명한)만 반대."],["indigenous, native, aboriginal",1,""],["adversity, hardship, misfortune",1,""]]},
{t:"groups", g:[["coherent, logical, consistent",1,""],["inept, incompetent, clumsy",1,""],["dormant, inactive, active",0,"active만 반대."],["soothe, calm, aggravate",0,"aggravate(악화시키다)만 반대."],["contempt, scorn, disdain",1,""],["gist, essence, main point",1,""],["assertive, timid, confident",0,"timid(소심한)만 반대."],["peripheral, marginal, central",0,"central만 반대."]]},
{t:"groups", g:[["dissipate, disperse, scatter",1,""],["conspicuous, noticeable, obscure",0,"obscure(눈에 띄지 않는)만 반대."],["bewilder, perplex, baffle",1,""],["undue, excessive, appropriate",0,"appropriate(적절한)만 반대."],["drench, soak, saturate",1,""],["obstinate, stubborn, flexible",0,"flexible만 반대."],["disprove, refute, confirm",0,"confirm(입증하다)만 반대."],["dismal, gloomy, dreary",1,""]]},
{t:"groups", g:[["appreciate, value, depreciate",0,"depreciate(가치를 떨어뜨리다)만 반대."],["sustain, maintain, support",1,""],["induce, cause, prevent",0,"prevent만 반대."],["presume, assume, suppose",1,""],["comprise, consist of, constitute",1,""],["considerate, thoughtful, kind",1,""],["partial, biased, impartial",0,"impartial(공정한)만 반대."],["tolerance, acceptance, intolerance",0,"intolerance만 반대."]]},

{t:"synrows", m:"syn", rows:[
 [["scarce","rare",1],["futile","fertile",0,"futile의 유의어는 fruitless"],["outweigh","surpass",1]],
 [["prudent","cautious",1],["apathy","passion",0,"apathy(무관심) ↔ passion"],["alter","modify",1]],
 [["meddle","interfere",1],["elicit","draw out",1],["obscure","vague",1]],
 [["adopt","adapt",0,"adopt(채택하다)와 adapt(적응하다)는 다른 말"],["sturdy","robust",1],["dread","fear",1]],
 [["lavish","extravagant",1],["inept","skillful",0,"inept(서투른) ↔ skillful"],["gist","essence",1]]]},
{t:"synrows", m:"syn", rows:[
 [["wane","decline",1],["salient","prominent",1],["hinder","facilitate",0,"hinder ↔ facilitate"]],
 [["dissipate","scatter",1],["provocative","inflammatory",1],["affluent","wealthy",1]],
 [["prelude","aftermath",0,"prelude(전조) ↔ aftermath(여파)"],["advent","arrival",1],["avert","prevent",1]],
 [["sheer","utter",1],["banish","welcome",0,"banish(추방하다) ↔ welcome"],["insular","narrow-minded",1]],
 [["indulgent","strict",0,"indulgent(관대한) ↔ strict"],["futile","useless",1],["anonymous","unnamed",1]]]},
{t:"synrows", m:"syn", rows:[
 [["consolidate","console",0,"console(위로하다)은 철자 함정, consolidate = strengthen"],["horde","crowd",1],["reckon","suppose",1]],
 [["indigenous","native",1],["subvert","undermine",1],["clique","faction",1]],
 [["opaque","transparent",0,"opaque ↔ transparent"],["grimace","frown",1],["vivacious","lively",1]],
 [["lofty","lousy",0,"lofty(높은, 고결한)와 lousy(형편없는)는 무관"],["wither","shrivel",1],["retention","keeping",1]],
 [["adversity","prosperity",0,"adversity(역경) ↔ prosperity(번영)"],["queue","line",1],["teem","swarm",1]]]},
{t:"synrows", m:"syn", rows:[
 [["stifle","suppress",1],["recall","remember",1],["keen","eager",1]],
 [["soar","plunge",0,"soar ↔ plunge"],["postpone","delay",1],["arrogant","haughty",1]],
 [["secular","sacred",0,"secular(세속의) ↔ sacred"],["perceive","detect",1],["woeful","mournful",1]],
 [["prudent","reckless",0,"prudent ↔ reckless"],["discard","throw away",1],["intuition","instinct",1]],
 [["petty","trivial",1],["vacant","occupied",0,"vacant ↔ occupied"],["multiple","numerous",1]]]},
{t:"synrows", m:"syn", rows:[
 [["conceal","reveal",0,"conceal ↔ reveal"],["norm","standard",1],["sturdy","robust",1]],
 [["mandatory","compulsory",1],["terminate","end",1],["deceit","deception",1]],
 [["intact","damaged",0,"intact ↔ damaged"],["exceed","surpass",1],["oblique","indirect",1]],
 [["ample","scanty",0,"ample ↔ scanty"],["enhance","improve",1],["ominous","threatening",1]],
 [["absurd","ridiculous",1],["amicable","hostile",0,"amicable ↔ hostile"],["rational","logical",1]]]},
{t:"synrows", m:"ant", rows:[
 [["thrive","wither",1],["valid","invalid",1],["passive","active",1]],
 [["contaminate","pollute",0,"pollute는 유의어"],["penalize","reward",1],["medieval","modern",1]],
 [["deplete","exhaust",0,"exhaust는 유의어"],["eloquent","inarticulate",1],["immediate","delayed",1]],
 [["constrict","expand",1],["lag","trail",0,"trail(뒤처지다)은 유의어"],["fertility","sterility",1]],
 [["affectionate","loving",0,"loving은 유의어"],["terminal","initial",1],["frustrated","satisfied",1]]]},
{t:"synrows", m:"ant", rows:[
 [["exaggerate","understate",1],["trivial","crucial",1],["vulnerable","susceptible",0,"susceptible은 유의어"]],
 [["rigorous","lax",1],["worthwhile","futile",1],["prevalent","rare",1]],
 [["generosity","greed",1],["reinforce","bolster",0,"bolster는 유의어"],["downturn","upturn",1]],
 [["diminish","enlarge",1],["legitimate","lawful",0,"lawful은 유의어"],["strenuous","effortless",1]],
 [["egocentric","selfish",0,"selfish는 유의어"],["avid","indifferent",1],["fragile","sturdy",1]]]},
{t:"synrows", m:"syn", rows:[
 [["obvious","evident",1],["alter","change",1],["minute","enormous",0,"minute(극히 작은) ↔ enormous"]],
 [["transparent","opaque",0,"transparent ↔ opaque"],["surpass","exceed",1],["venue","site",1]],
 [["implicit","implied",1],["bestow","confer",1],["facilitate","ease",1]],
 [["wicked","virtuous",0,"wicked ↔ virtuous"],["consent","permission",1],["allocate","allot",1]],
 [["dubious","questionable",1],["descend","ascend",0,"descend ↔ ascend"],["expel","banish",1]]]},

{t:"prefix", q:"밑줄 친 접두사의 의미가 나머지 넷과 다른 것은?", o:[["infiltrate","in"],["insert","in"],["infuse","in"],["incorporate","in"],["indiscriminate","in"]], k:5, e:"①~④의 in-은 ‘안으로(into)’, indiscriminate의 in-은 ‘부정(not)’이다."},
{t:"prefix", q:"밑줄 친 접두사의 의미가 나머지 넷과 다른 것은?", o:[["immoral","im"],["illegible","il"],["irrational","ir"],["indefensible","in"],["imprisonment","im"]], k:5, e:"①~④는 ‘부정(not)’, imprisonment의 im-은 ‘안으로(into)’ — 감옥 안에 넣음."},
{t:"prefix", q:"다음 중 밑줄 친 부분이 ‘가로질러, 넘어서’의 의미인 접두사가 아닌 것은?", o:[["transmit","trans"],["transcend","trans"],["transaction","trans"],["transparent","trans"],["tranquility","tran"]], k:5, e:"tranquility(평온)는 trans- 접두사가 아니라 라틴어 tranquillus(고요한)에서 왔다."},
{t:"prefix", q:"밑줄 친 접두사의 의미가 나머지 넷과 다른 것은?", o:[["unprecedented","un"],["untold","un"],["unshaded","un"],["untainted","un"],["uncover","un"]], k:5, e:"①~④의 un-은 ‘~이 아닌(not)’, uncover의 un-은 ‘동작을 거꾸로 하다(덮개를 벗기다)’이다."},
{t:"prefix", q:"밑줄 친 out-이 ‘~보다 더 …하다(능가하다)’의 의미로 쓰이지 않은 것은?", o:[["outscore","out"],["outperform","out"],["outweigh","out"],["outnumber","out"],["outstretch","out"]], k:5, e:"outstretch의 out-은 ‘밖으로’이다. 나머지는 ‘~보다 더 …하다’."},
{t:"prefix", q:"다음 중 밑줄 친 부분이 ‘죽이다’의 의미가 아닌 것은?", o:[["herbicide","cide"],["pesticide","cide"],["homicide","cide"],["insecticide","cide"],["coincide","cide"]], k:5, e:"coincide는 co(함께)+incidere(일어나다, 떨어지다)에서 왔다. 나머지 -cide는 ‘죽임’."},

{t:"deriv", q:"다음 중 단어와 명사형의 연결이 옳지 않은 것은?", o:[["deceive","deceit",1],["perceive","perception",1],["conceive","conception",1],["receive","reception",1],["retain","retension",0]], f:"retention", e:"retain의 명사형은 retention이다(Day 47)."},
{t:"deriv", q:"다음 중 단어와 명사형의 연결이 옳지 않은 것은?", o:[["persist","persistence",1],["exist","existence",1],["resist","resistance",1],["assist","assistance",1],["insist","insistance",0]], f:"insistence", e:"insist의 명사형은 insistence이다. persistence(Day 29)와 같은 -ence."},
{t:"deriv", q:"다음 중 동사와 명사형의 연결이 옳지 않은 것은?", o:[["abolish","abolition",1],["deplete","depletion",1],["distribute","distribution",1],["presume","presumption",1],["commence","commencion",0]], f:"commencement", e:"commence의 명사형은 commencement이다."},
{t:"deriv", q:"다음 중 명사와 형용사형의 연결이 옳지 않은 것은?", o:[["apathy","apathetic",1],["empathy","empathetic",1],["prejudice","prejudiced",1],["courtesy","courteous",1],["symmetry","symmetrous",0]], f:"symmetrical", e:"symmetry의 형용사형은 symmetrical이다."},
{t:"deriv", q:"다음 중 형용사와 명사형의 연결이 옳지 않은 것은?", o:[["vulnerable","vulnerability",1],["susceptible","susceptibility",1],["frail","frailty",1],["sober","sobriety",1],["obstinate","obstination",0]], f:"obstinacy", e:"obstinate의 명사형은 obstinacy이다."},
{t:"deriv", q:"다음 중 동사와 형용사형의 연결이 옳지 않은 것은?", o:[["provoke","provocative",1],["persuade","persuasive",1],["oblige","obligatory",1],["conserve","conservative",1],["deceive","deceitive",0]], f:"deceptive", e:"deceive의 형용사형은 deceptive(또는 deceitful)이다."},

{t:"spell", o:["rehabilitate","beaurocracy","controversial","archaeological","spontaneous"], k:2, f:"bureaucracy", e:"bureaucracy(관료제)가 바른 철자다."},
{t:"spell", o:["qulified","superstition","feminine","trickery","astound"], k:1, f:"qualified", e:"qualified가 바른 철자다. 단어장 원본에도 qulified로 잘못 인쇄되어 있으니 주의."},
{t:"spell", o:["anthropology","infrastructure","camouflauge","comprehensible","perplexed"], k:3, f:"camouflage", e:"camouflage가 바른 철자다."},
{t:"spell", o:["psychiatrist","unprecedented","inconsistency","hypocritical","predecesor"], k:5, f:"predecessor", e:"predecessor(전임자)가 바른 철자다."},
{t:"spell", o:["perspriation","synchronize","chemotherapy","hemisphere","charlatan"], k:1, f:"perspiration", e:"perspiration(땀; 노력)이 바른 철자다."},
{t:"spell", o:["narcisistic","reimburse","scrutinize","reminiscence","aesthetic"], k:1, f:"narcissistic", e:"narcissistic은 s가 두 번(narci-ss-istic)이다."},
{t:"spell", o:["geneology","celestial","procrastinate","itinerary","introspection"], k:1, f:"genealogy", e:"genealogy(가계)가 바른 철자다. -logy 앞이 a이다."},
{t:"spell", o:["sovereignty","proliferation","indispensible","decentralization","conspicuous"], k:3, f:"indispensable", e:"indispensable이 바른 철자다(-able)."},
{t:"spell", o:["antidepressant","abreviation","consolidate","dissonance","indigenous"], k:2, f:"abbreviation", e:"abbreviation은 b가 두 번이다."},
{t:"spell", o:["apprenticeship","prerequisite","interuption","complementary","superstition"], k:3, f:"interruption", e:"interruption은 r이 두 번이다."},

{t:"cross", a:"heart", d:["heard","hears","heats","hurts"], c:[
 ["the treatment of cancer and other diseases using chemical substances","She lost her hair during six months of ____.","chemotherapy",2],
 ["an object that has survived from an earlier time","This old coin is a ____ of the Roman Empire.","relic",2],
 ["to take a quick, deep breath because of surprise or pain","The audience began to ____ when the magician vanished.","gasp",2],
 ["an act of breaking a law, rule or agreement","Sharing the data was a serious ____ of the contract.","breach",2],
 ["the main stem of a plant that supports its leaves or flowers","The sunflower's tall ____ bent in the strong wind.","stalk",2]]},
{t:"cross", a:"brain", d:["drain","grain","braid","brawn"], c:[
 ["to move around in a busy, energetic way","Shoppers ____ through the market on Saturday mornings.","bustle",1],
 ["to help someone return to a healthy or normal life","The center works to ____ patients after serious injuries.","rehabilitate",1],
 ["to have enough money to pay for something","We can't ____ a new car this year.","afford",1],
 ["not damaged or harmed in any way","The ancient vase was found completely ____.","intact",1],
 ["a person or thing that causes annoyance","The barking dog next door is a real ____.","nuisance",1]]},
{t:"cross", a:"storm", d:["store","stork","story","stomp"], c:[
 ["to make a solid become part of a liquid","Stir the water until the sugar begins to ____.","dissolve",3],
 ["final; coming at the end of a process","Winning the championship was his ____ goal.","ultimate",3],
 ["a high level of skill or ability","Applicants must show ____ in at least two languages.","proficiency",3],
 ["cruel and unfair use of power by a ruler","The people finally rose up against years of ____.","tyranny",3],
 ["having a modest opinion of one's own importance","Despite his fame, he remained ____ and kind.","humble",3]]},
{t:"cross", a:"plant", d:["plane","plans","slant","paint"], c:[
 ["to cause something to start, often suddenly","The teacher's comment helped ____ a lively debate.","spark",2],
 ["to move wings up and down quickly","The bird began to ____ its wings and took off.","flap",2],
 ["very generous, expensive or luxurious","They held a ____ wedding with five hundred guests.","lavish",2],
 ["to fill someone or something with a particular quality","The new coach managed to ____ the team with confidence.","infuse",2],
 ["having wandered away from home; lost","She took in a ____ cat she found in the rain.","stray",2]]},
{t:"cross", a:"smile", d:["smell","slime","while","spike"], c:[
 ["a useful or valuable person or thing","Her language skills are a great ____ to the company.","asset",2],
 ["an animal that eats both plants and meat","A bear is an ____ that eats berries as well as fish.","omnivore",2],
 ["the ability to say clever and funny things","Her quick ____ made everyone at the table laugh.","wit",2],
 ["to shine unsteadily, going bright and dim","The candle began to ____ in the breeze.","flicker",2],
 ["the place where an event takes place","The stadium was chosen as the ____ for the final match.","venue",2]]},
{t:"cross", a:"clean", d:["clear","cleat","glean","ocean"], c:[
 ["a small group of people who do not let others join them","She felt left out by the popular ____ at school.","clique",1],
 ["very tall; noble or high in purpose","The organization has ____ goals, such as ending poverty.","lofty",1],
 ["to gradually become weaker or less","His strength began to ____ as the fever continued.","ebb",1],
 ["lack of interest or enthusiasm","Voter ____ led to a very low turnout.","apathy",1],
 ["a usual or accepted standard of behavior","Working from home has become the ____ for many people.","norm",1]]},
{t:"cross", a:"dream", d:["dread","cream","drama","steam"], c:[
 ["to make something more beautiful by decorating it","Colorful lanterns ____ the streets during the festival.","adorn",2],
 ["to step heavily on something and crush it","Please don't ____ the flowers in the garden.","trample",2],
 ["to spoil the surface of something by writing or drawing on it","Vandals tried to ____ the statue with paint.","deface",2],
 ["to move or develop more slowly than others","Rural areas still ____ behind cities in internet access.","lag",2],
 ["to move goods into or out of a country illegally","The gang tried to ____ diamonds across the border.","smuggle",2]]},
{t:"cross", a:"light", d:["night","fight","sight","lifts"], c:[
 ["to move lightly and quickly up and down or back and forth","Flags began to ____ in the evening breeze.","flutter",2],
 ["causing sadness; very poor in quality","The team's ____ performance disappointed the fans.","dismal",2],
 ["the ability to move quickly and easily","Gymnasts need strength, balance and ____.","agility",2],
 ["to break suddenly into many small pieces","The glass will ____ if you drop it on the floor.","shatter",2],
 ["extremely impressive or beautiful","The view from the top of the mountain was ____.","stunning",2]]}
];
