import type { WeatherReport } from "../../../../../contract/weather";

/** 天気の取り方。どこから取るかは、動かす場所が決める。取れなければ投げる。 */
export type WeatherSource = () => Promise<WeatherReport>;
