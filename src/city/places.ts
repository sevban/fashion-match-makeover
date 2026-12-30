import type { SignName } from './signs';
import type { Kind } from './buildings';

/** Where a level is on the map: how it is built, the big sign on it if it has one, and its name. */
export interface Spot {
  kind: Kind;
  sign?: SignName;
  name: string;
}

/** A line for each girl's district, with 15 places in the order her story visits them. Each is `kind/sign Name`. */
const DISTRICTS = [
  // Mia
  'shop/coffee Café, cart/coffee Coffee cart, stall/croissant Terrace, park/letter Letterbox, street Rainy street, bridge/lock Lock bridge, hall/popcorn Cinema, golf Mini golf, tall/brush Art studio, fair Funfair, house/gift Mia’s birthday, house/pan Kitchen, stage/music Concert, beach Beach, roof/rose Rooftop',
  // Leila
  'airport/suitcase Airport, shop/coffee Coffee bar, park/map Old town, stall/noodles Night market, bridge/camera Bridge, hill Mountain, airport Night flight, house/pan Kitchen, beach Seaside, hill/coffee Sunrise hill, camp Campsite, house/map Rainy day, stage/music Dance hall, hall/camera Gallery, roof/rose Rooftop',
  // Ingrid
  'shop/coffee Corner table, bridge Her first bridge, park/clock Meeting point, hall/pencil Model city, tall/pencil Her office, hall/clock Museum, tram Tram stop, shop/bread Hidden bakery, house/wrench Bookshelf, park/bread Picnic, bridge/star New bridge, tall/music Empty office, house/plant Dream house, park/heart Weekend, roof/heart Balcony',
  // Amara
  'stage/card Magic show, stall/card Card table, house/phone Your home, cart/coffee Coffee cart, shop/card Magic shop, house/rabbit Gerald’s house, shop/noodles Dinner, park/key Secret garden, stage/star Trick stage, hall/star Backstage, tall/card Practice room, hall/ticket Rehearsal, stage/ticket Big theatre, street Lamp walk, park/card Queen of hearts',
  // Rosa
  'shop/rose Flower shop, cart/rose Flower cart, shop/plant Pot shop, glass/rose Flower school, hall/book Library, park/heart First yes, van/rose Deliveries, stall/rose Flower market, shop/rose Bouquet class, field Daisy field, hall/rose Wedding hall, glass/heart Tulip house, house/plant Window box, field Poppy field, house/rose Rosa’s home',
  // Yuki
  'shop/sushi Sushi bar, shop/noodles Eleven courses, stall/sushi Wasabi stand, pagoda Sushi school, shop/sushi First lesson, tall/sushi Practice kitchen, stall/fish Fish market, park/fish Koi pond, shop/pizza Pizza night, street/star Lantern street, house/pan Your kitchen, park/heart Good news bench, shop/star Critic’s table, hall/star Five stars, pagoda/heart Two places',
  // Maeve
  'glass/plant Ivy corner, glass Fern house, glass/wrench Old greenhouse, field Weed patch, house/book Cactus corner, cart/plant Seed cart, glass/fish Leaky roof, hill/rose Wild meadow, park/coffee Muddy path, glass/rose Orchid house, glass/brush Green door, field Lemon grove, hall/plant Opening day, glass/star Palm house, house/plant Maeve’s home',
  // Stella
  'street/map Street sign, tram Bus stop, dome Observatory, dome/star Saturn night, cart/coffee Night coffee, roof/telescope Dark rooftop, hill/star Starlit hill, shop/croissant Sunset breakfast, street/map Lost again, shop/pencil Napkin café, field/star Meteor field, hall/telescope Lecture hall, shop/map Map shop, park/icecream Daytime date, dome/heart Star dome',
  // Nadia
  'shop/key Escape room, hall/clock One second left, park/key Riddle corner, house/phone First ring, park/key Park bench, shop/coffee Secret café, tall/letter Code tower, shop/pencil Puzzle shop, tall/key Locked flat, shop/lock Test room, stall/ticket Hint stand, house/cake Birthday, street/key Treasure hunt, park/heart Last clue, house/book Her diary',
  // Camille
  'shop/cake Cake shop, shop/croissant Pastry bar, hall/cup Contest office, stall/cake Cake tasting, shop/bread Flour mill, shop/pan Test kitchen, stall/croissant Croissant stand, house/book Lost recipe, shop/cookie Tart shop, stage/music Dance night, van/cake Cake rescue, house/rose Sugar flowers, hall/cake Contest day, stage/cup Winner’s stage, park/cake Two forks',
  // Zoe
  'balloon Landing spot, cart/map Balloon rides, roof Viewpoint, park/star Practice wall, stage/mic Karaoke bar, park/heart The deal, balloon Three metres up, van/music Road trip, shop/heart Balloon workshop, balloon Take-off, hill/star Golden valley, field/croissant Lucky cow, fair Balloon festival, stage/mic Her turn, balloon/heart What’s next',
  // Hana
  'tower/mic Radio station, tall/music Your song, house/phone Next call, shop/noodles Early lunch, hall/popcorn Cinema, house/clock Three alarms, shop/pizza Early dinner, tower/music Studio, tower/heart On air, shop/music Record shop, roof/star Sunrise studio, street/clock Night walk, tower/phone Call-in show, cart/coffee Early breakfast, tower/heart Last song',
  // Katya
  'rink Ice rink, rink/star Skate school, park/skate Rink side, street/skate The stairs, rink/heart First lesson, cart/coffee Hot chocolate, rink/cup Full lap, shop/clock Glass door, shop/music Violin shop, rink Frozen lake, house/star Snowy night, shop/shirt Costume shop, hall/skate Big show, rink/music Slow dance, park/heart Snow garden',
  // Priya
  'hall/book Library, park/book Reading bench, shop/book Bookshop, hall/pencil Research room, shop/pencil Napkin date, tall/book Her desk, stall/noodles Noodle stand, street/book Rainy walk, house/book Window seat, stall/letter Old book stall, park/pencil Story garden, bridge/book Quiet bridge, tall/pencil Typing room, shop/star Book launch, house/heart The ending',
  // June
  'fair Ferris wheel, stall/icecream Candyfloss, fair/wrench Old wheel, shop/wrench Workshop, shop/wrench Toolbox shop, stall/brush Paint stand, stage/robot Bumper cars, shop/music Music box, fair Carousel, house/pencil Secret poems, street/star Last bulb, fair/heart First turn, stage/ticket Opening night, fair/star Top of the wheel, park/heart Two names',
  // Valentina
  'shop/gift Parcel shop, hall/shoe Salsa school, hall/music Dance class, house/music Broom practice, street/heart After class, house/pan Dancing kitchen, stage/shoe First full song, hall/ticket Sign-up desk, street/music Street dance, shop/camera Photo shop, house/clock Night before, shop/shoe Shoe shop, stage/star The final, stage/cup Trophy stage, hall/heart One more',
  // Celeste
  'shop/perfume Perfume shop, shop/heart Scent bar, shop/cat Cat corner, park/bread Rain and toast, shop/perfume Little bottles, field Lavender field, house/noodles Sick day, hall/perfume Perfume shelf, park/perfume Blindfold test, street Storm street, stall/perfume Scent market, hall/book Old books, shop/coffee First café, cart/coffee No more nerves, house/perfume Your bottle',
  // Robin
  'park/chess Chess tables, stall/chess Rematch, tall/chess Chess club, hall/cup Table tennis, golf Mini golf, park/book Pigeon square, shop/shirt Scarf shop, cart/rose Rival’s roses, shop/cookie Biscuit shop, house/coffee Training night, hall/chess Rival’s club, shop/robot Arcade, stage/chess The final, stage/cup Checkmate, park/heart Back in the park',
  // Aiyana
  'airport/clock Late flight, airport/coffee Window seat, tram Lisbon, pagoda Tokyo, park/icecream One hour, house/letter Magnet fridge, airport/map Wrong gate, pyramid Cairo, airport/heart Goodnight call, hill/clock Snow day, airport/map Tiny plane, hill/star Sunset sky, park/bread Missed sandwich, house/key Your door, house/suitcase Landed',
  // Eve
  'shop/heart Matchmaker, hall/heart Couples hall, shop/letter Long form, field/heart Horse field, shop/noodles Match two, park/bread Two sandwiches, shop/shirt Beret shop, tall/pencil Her notes, stage/music Big party, street/heart Quiet street, tower/heart Love meter, hall/letter Second test, bridge/lock Love locks, park/clock Just late, roof/heart Closed tonight',
];

export const SPOTS: Spot[] = DISTRICTS.flatMap((line) =>
  line.split(', ').map((spot) => {
    const [, kind, sign, name] = /^(\w+)(?:\/(\w+))? (.+)$/.exec(spot)!;
    return { kind: kind as Kind, sign: sign as SignName | undefined, name };
  }),
);
