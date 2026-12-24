import validateLinks from "remark-validate-links";

// 既定では git のリモートを見て、GitHub の URL まで検査する。見るのはリポジトリの中のリンクだけにする
export default { plugins: [[validateLinks, { repository: false }]] };
