/**
 * 07f_syllabus_data.js - Global Success Grades 6, 7, 8, 9 (Units 1-12) Curated Dictionary Syllabus
 * 48 Units x 5 high-value collocation/polysemy headwords = 240 ready-to-generate entries.
 */

const SyllabusData = (function () {
  const PACK = {
    '6': [
      [1, 'My New School', 'subject:n,uniform:n,activity:n,club:n,share:v'],
      [2, 'My House', 'room:n,house:n,floor:n,furniture:n,wall:n'],
      [3, 'My Friends', 'friend:n,party:n,appearance:n,kind:adj,care:v'],
      [4, 'My Neighbourhood', 'street:n,way:n,square:n,quiet:adj,turn:v'],
      [5, 'Natural Wonders of Viet Nam', 'island:n,desert:n,nature:n,trip:n,wonder:n'],
      [6, 'Our Tet Holiday', 'wish:n,celebrate:v,lucky:adj,present:n,family:n'],
      [7, 'Television', 'channel:n,programme:n,comedy:n,viewer:n,educational:adj'],
      [8, 'Sports and Games', 'match:n,sport:n,fit:adj,career:n,win:v'],
      [9, 'Cities of the World', 'city:n,weather:n,market:n,landmark:n,food:n'],
      [10, 'Our Houses in the Future', 'appliance:n,space:n,energy:n,future:n,smart:adj'],
      [11, 'Our Greener World', 'plastic:n,rubbish:n,environment:n,recycle:v,save:v'],
      [12, 'Robots', 'robot:n,role:n,guard:n,repair:v,daily:adj']
    ],
    '7': [
      [1, 'Hobbies', 'hobby:n,collect:v,benefit:n,patient:adj,free:adj'],
      [2, 'Healthy Living', 'health:n,habit:n,diet:n,exercise:n,avoid:v'],
      [3, 'Community Service', 'community:n,volunteer:n,donate:v,elderly:adj,service:n'],
      [4, 'Music and Arts', 'art:n,concert:n,perform:v,instrument:n,portrait:n'],
      [5, 'Food and Drink', 'dish:n,recipe:n,ingredient:n,taste:n,meal:n'],
      [6, 'A Visit to a School', 'exam:n,facility:n,library:n,outdoor:adj,pass:v'],
      [7, 'Traffic', 'traffic:n,sign:n,rule:n,road:n,safety:n'],
      [8, 'Films', 'film:n,review:n,director:n,scene:n,character:n'],
      [9, 'Festivals around the World', 'festival:n,parade:n,costume:n,tradition:n,feast:n'],
      [10, 'Energy Sources', 'source:n,power:n,solar:adj,bill:n,reduce:v'],
      [11, 'Travelling in the Future', 'transport:n,system:n,fuel:n,convenient:adj,speed:n'],
      [12, 'English-speaking Countries', 'culture:n,native:adj,capital:n,symbol:n,coast:n']
    ],
    '8': [
      [1, 'Leisure Time', 'leisure:n,balance:n,message:n,craft:n,crazy:adj'],
      [2, 'Life in the Countryside', 'harvest:n,crop:n,village:n,peaceful:adj,herd:v'],
      [3, 'Teenagers', 'pressure:n,stress:n,account:n,focus:v,bully:n'],
      [4, 'Ethnic Groups of Viet Nam', 'custom:n,feature:n,minority:n,raise:v,costume:n'],
      [5, 'Our Customs and Traditions', 'tradition:n,offering:n,ceremony:n,respect:n,worship:v'],
      [6, 'Lifestyles', 'lifestyle:n,online:adj,interact:v,practice:n,greet:v'],
      [7, 'Environmental Protection', 'pollution:n,habitat:n,species:n,protect:v,footprint:n'],
      [8, 'Shopping', 'bargain:n,price:n,discount:n,customer:n,complaint:n'],
      [9, 'Natural Disasters', 'disaster:n,damage:n,warning:n,victim:n,property:n'],
      [10, 'Communication in the Future', 'network:n,connection:n,signal:n,barrier:n,instant:adj'],
      [11, 'Science and Technology', 'invention:n,experiment:n,device:n,discover:v,solution:n'],
      [12, 'Life on Other Planets', 'planet:n,gravity:n,atmosphere:n,condition:n,trace:n']
    ],
    '9': [
      [1, 'Local Community', 'community:n,craft:n,preserve:v,facility:n,function:n'],
      [2, 'City Life', 'decision:n,congestion:n,public:adj,amenity:n,metro:n'],
      [3, 'Healthy Living for Teens', 'priority:n,deadline:n,mental:adj,delay:v,counsellor:n'],
      [4, 'Remembering the Past', 'heritage:n,generation:n,structure:n,promote:v,deep:adj'],
      [5, 'Our Experiences', 'experience:n,confidence:n,memory:n,explore:v,theme:n'],
      [6, 'Vietnamese Lifestyle: Then and Now', 'opportunity:n,freedom:n,privacy:n,dependent:adj,replace:v'],
      [7, 'Natural Wonders of the World', 'destination:n,access:n,permit:n,sustainable:adj,peak:n'],
      [8, 'Tourism', 'tourism:n,agency:n,itinerary:n,brochure:n,smooth:adj'],
      [9, 'World Englishes', 'variety:n,fluent:adj,standard:n,official:adj,exchange:n'],
      [10, 'Planet Earth', 'ecosystem:n,climate:n,balance:n,reserve:n,threat:n'],
      [11, 'Electronic Devices', 'device:n,feature:n,material:n,portable:adj,screen:n'],
      [12, 'Career Paths', 'career:n,qualification:n,passion:n,demand:n,skill:n']
    ]
  };

  const POS_FULL = { n: 'noun', v: 'verb', adj: 'adjective', adv: 'adverb' };

  function getUnitMeta(grade, unit) {
    const list = PACK[String(grade)] || [];
    const found = list.find((row) => row[0] === Number(unit));
    if (!found) return { grade: String(grade), unit: String(unit), title: 'Unit ' + unit, words: [] };
    const words = found[2].split(',').map((tok) => {
      const [hw, p] = tok.split(':');
      return { headword: hw.trim(), pos: POS_FULL[p] || 'noun' };
    });
    return { grade: String(grade), unit: String(unit), title: found[1], words };
  }

  function buildFullSyllabusRows() {
    const ts = nowGmt7();
    const rows = [];
    ['6', '7', '8', '9'].forEach((g) => {
      const units = PACK[g] || [];
      units.forEach(([u, title, wStr]) => {
        const uPad = String(u).padStart(2, '0');
        wStr.split(',').forEach((tok, idx) => {
          const [hw, p] = tok.split(':');
          rows.push({
            Vocab_ID: `VS_${g}_${uPad}_${String(idx + 1).padStart(2, '0')}`,
            Grade: g,
            Unit: String(u),
            Unit_Title: title,
            Headword: hw.trim(),
            Pos: POS_FULL[p] || 'noun',
            Priority: idx < 3 ? 'HIGH' : 'NORMAL',
            Updated_At: ts,
            Is_Deleted: '0',
            Meta_Json: JSON.stringify({ curriculum: 'Global Success' })
          });
        });
      });
    });
    return rows;
  }

  async function seedSyllabusToStore() {
    const existing = new Set((AppShell.state.data.vocabSyllabus || []).map((v) => v.Vocab_ID));
    const all = buildFullSyllabusRows();
    const toAdd = all.filter((r) => !existing.has(r.Vocab_ID));
    if (!toAdd.length) {
      return { added: 0, total: all.length };
    }
    await ApiSync.upsertAndCache('VOCAB_SYLLABUS', toAdd);
    ObsLogger.logActivity('SYLLABUS_SEED', `Da nap ${toAdd.length} tu khung Global Success 6-9 (48 Unit).`);
    return { added: toAdd.length, total: all.length };
  }

  return { PACK, getUnitMeta, buildFullSyllabusRows, seedSyllabusToStore };
})();

window.SyllabusData = SyllabusData;
