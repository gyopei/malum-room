import type {
  ActionRequest,
  ActionResponse,
  RoomActions,
} from "../../contract/actions";
import type { CollectStatus } from "../../contract/library";
import type { ShowingsCollector } from "../../server/src/actions/room-actions";

type Showings = ActionRequest<"saveShowings">;
type Day = Showings["days"][number];

/** お気に入りの映画館が無ければ、見本の館を入れて、上映を集める。 */
export async function openTheatre(actions: RoomActions): Promise<void> {
  const { theatres }: ActionResponse<"getShowings"> = await actions.getShowings(
    {},
  );
  if (theatres.length > 0) return;
  await actions.saveTheatres({
    theatres: [{ name: "見本座", url: "https://example.com/cinema" }],
  });
  await actions.collectShowings({});
}

/** 見本の集め役。頼まれると、作りものの上映をすぐに `deliver` で届ける。様子は、立ち上げ直すと忘れる。 */
export function sampleShowingsCollector(
  deliver: (showings: Showings) => Promise<unknown>,
  now: () => Date,
): ShowingsCollector {
  const idle: CollectStatus = { running: false, error: null, asOf: null };
  const statuses = new Map<number, CollectStatus>();
  const status = (theatreId: number) => statuses.get(theatreId) ?? idle;
  return {
    status: (theatreId) => Promise.resolve(status(theatreId)),

    start({ theatre: { id }, dates }) {
      statuses.set(id, { ...status(id), running: true, error: null });
      void deliver({ theatreId: id, days: dates.map(sampleDay) });
      return Promise.resolve();
    },

    async finish(theatreId, save) {
      try {
        await save();
        statuses.set(theatreId, { ...idle, asOf: now().toISOString() });
      } catch (error) {
        console.error("集まった上映を並べられなかった", error);
        const { asOf } = status(theatreId);
        statuses.set(theatreId, { ...idle, asOf, error: "並べられなかった" });
      }
      return status(theatreId);
    },
  };
}

/** どの日も同じ上映。4日分を頼まれたときだけ、最後の日は、まだ発表が無いことにする。 */
function sampleDay(date: string, index: number): Day {
  return index === 3
    ? { date, isAnnounced: false, showings: [] }
    : { date, isAnnounced: true, showings: sampleProgram };
}

// どれも作りもの。example.com は、見本に使うために空けてあるドメイン
const sampleProgram: Day["showings"] = [
  {
    title: "灯台守の休日",
    listedTitle: "灯台守の休日",
    startsAt: "10:20",
    endsAt: "12:15",
    url: "https://example.com/cinema/lighthouse",
  },
  {
    title: "灯台守の休日",
    listedTitle: "灯台守の休日",
    startsAt: "18:10",
    endsAt: "20:05",
    url: "https://example.com/cinema/lighthouse",
  },
  {
    title: "夜行バスは海をこえる",
    listedTitle: "（字幕）夜行バスは海をこえる【IMAX】",
    startsAt: "18:30",
    endsAt: "20:45",
    formats: ["字幕", "IMAX"],
    url: "https://example.com/cinema/night-bus",
  },
  {
    title: "ちいさな時計屋と、とても長い名前をもつ町の、冬のはじまりの話",
    listedTitle:
      "（吹替）ちいさな時計屋と、とても長い名前をもつ町の、冬のはじまりの話",
    startsAt: "19:00",
    formats: ["吹替"],
    url: "https://example.com/cinema/clockmaker",
  },
  {
    title: "夜行バスは海をこえる",
    listedTitle: "夜行バスは海をこえる 公開記念舞台挨拶",
    startsAt: "19:30",
    endsAt: "22:10",
    isStageGreeting: true,
    url: "https://example.com/cinema/night-bus",
  },
  {
    title: "夜行バスは海をこえる",
    listedTitle: "（吹替）夜行バスは海をこえる",
    startsAt: "22:40",
    endsAt: "00:55",
    formats: ["吹替"],
    url: "https://example.com/cinema/night-bus",
  },
];
