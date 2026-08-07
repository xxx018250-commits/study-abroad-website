const Loader = {
  async loadJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`加载失败: ${url} (${res.status})`);
    return res.json();
  },
  async allSchools() {
    if (!this._schools) this._schools = await this.loadJSON("data/schools.json");
    return this._schools;
  },
  async schoolById(id) {
    const list = await this.allSchools();
    return list.find(s => s.id === id) || null;
  },
};
