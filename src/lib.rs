mod analysis;
#[cfg(target_arch = "wasm32")]
mod wasm;
use analysis::analyze;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
pub type Result<T> = std::result::Result<T, String>;

#[derive(Clone, Copy, Debug, PartialEq, Default, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Product {
    #[default]
    Arita,
    Yame,
}
impl Product {
    pub fn title(self) -> &'static str {
        match self {
            Self::Arita => "Arita porcelain tableware",
            Self::Yame => "Yame matcha",
        }
    }
    pub fn ja(self) -> &'static str {
        match self {
            Self::Arita => "有田焼テーブルウェア",
            Self::Yame => "八女抹茶",
        }
    }
}
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Company {
    pub company: String,
    pub country: String,
    pub channel: String,
    pub email: String,
    pub source: String,
    pub evidence: String,
}
#[derive(Default, Serialize, Deserialize, Clone)]
pub struct Progress {
    pub status: Status,
    pub subject: String,
    pub body: String,
    pub checked: bool,
    pub notes: String,
    pub due: String,
    pub events: Vec<String>,
    pub method: String,
}
#[derive(Default, Serialize, Deserialize, Clone, Copy, PartialEq, Debug)]
#[serde(rename_all = "snake_case")]
pub enum Status {
    #[default]
    New,
    Draft,
    Approved,
    Hold,
}
#[derive(Serialize, Deserialize, Clone)]
pub struct Lead {
    pub id: usize,
    pub info: Company,
    pub progress: [Progress; 2],
}
#[derive(Default, Serialize, Deserialize, Clone)]
pub struct Workspace {
    pub revision: u64,
    pub product: Product,
    pub leads: Vec<Lead>,
}

#[derive(Deserialize)]
#[serde(tag = "action", rename_all = "snake_case")]
pub enum Action {
    Product {
        product: Product,
    },
    Import {
        csv: String,
    },
    Reset,
    Draft {
        id: usize,
        style: Style,
    },
    Save {
        id: usize,
        subject: String,
        body: String,
    },
    Approve {
        id: usize,
        confirmed: bool,
    },
    Hold {
        id: usize,
    },
    Restore {
        id: usize,
    },
    Note {
        id: usize,
        notes: String,
        due: String,
    },
    Export,
    Print {
        id: usize,
    },
}
#[derive(Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Style {
    Catalog,
    Sample,
    Intro,
}
#[derive(Deserialize)]
pub struct Request {
    pub revision: u64,
    #[serde(flatten)]
    pub action: Action,
}
#[derive(Deserialize)]
pub struct Copy {
    pub subject: String,
    pub body: String,
}
fn valid_text(s: &str, max: usize) -> bool {
    !s.trim().is_empty() && s.chars().count() <= max && !s.chars().any(char::is_control)
}
fn valid_email(s: &str) -> bool {
    s.is_empty()
        || s.split_once('@').is_some_and(|(a, b)| {
            !a.is_empty()
                && b.contains('.')
                && !b.starts_with('.')
                && !b.ends_with('.')
                && !b.contains('@')
                && s.len() < 255
                && s.chars()
                    .all(|c| c.is_ascii_alphanumeric() || "@._+-".contains(c))
        })
}
fn valid_date(d: &str) -> bool {
    if d.is_empty() {
        return true;
    }
    let [y, m, day]: [u32; 3] = match d
        .split('-')
        .map(str::parse)
        .collect::<std::result::Result<Vec<_>, _>>()
        .ok()
        .and_then(|a| a.try_into().ok())
    {
        Some(v) => v,
        None => return false,
    };
    let max = match m {
        2 if y % 4 == 0 && (y % 100 != 0 || y % 400 == 0) => 29,
        2 => 28,
        4 | 6 | 9 | 11 => 30,
        _ => 31,
    };
    (1..=12).contains(&m)
        && (1..=max).contains(&day)
        && d == format!("{y:04}-{m:02}-{day:02}")
        && y > 0
        && y < 10000
}
fn clean_csv(s: &str) -> String {
    if s.trim_start()
        .starts_with(['=', '+', '-', '@', '＝', '＋', '－', '＠'])
        || s.starts_with(['\r', '\t', '\n'])
    {
        format!("'{s}")
    } else {
        s.to_string()
    }
}
fn local_copy(c: &Company, p: Product, a: &analysis::Analysis, style: Style) -> Copy {
    let product = p.title();
    let context = match c.channel.as_str() {
        "wholesale" => "a potential addition to your wholesale range",
        "retail" => "a possible fit for your retail assortment",
        "hospitality" => "an option for your hospitality team",
        _ => "a possible addition to your range",
    };
    let ask = match style {
        Style::Catalog => "May I send a short product sheet for your review?",
        Style::Sample => "Would you be interested in discussing sample options?",
        Style::Intro => "Who on your team would be the right person to speak with about sourcing?",
    };
    let evidence = c.evidence.to_ascii_lowercase();
    let detail = match p {
        Product::Arita if evidence.contains("restaurant") => {
            "For your restaurant buyers, we could group plates and bowls by serving size to make it easier to compare options."
        }
        Product::Arita if evidence.contains("seasonal") => {
            "For your seasonal range, we could discuss a small selection of coordinated pieces rather than a full dinner set."
        }
        Product::Yame if evidence.contains("cafe") => {
            "For a cafe menu, I can help compare options for serving straight or with milk."
        }
        Product::Arita => {
            "We could start with a selection of plates and bowls tailored to your preferred sizes."
        }
        Product::Yame => {
            "We could start by discussing your preferred flavor profile and preparation method."
        }
    };
    let quote = a.quote.to_ascii_lowercase();
    let opening = if ["welcome new", "welcomes new"].iter().any(|verb| {
        ["suppliers", "dinnerware suppliers"]
            .iter()
            .any(|noun| quote.contains(&format!("{verb} {} {noun}", a.hit)))
    }) {
        format!("I saw your call for new suppliers of {}.", a.hit)
    } else {
        format!("I noticed your mention of {}.", a.hit)
    };
    let why = if a.points[4] >= 15 {
        "I'd like to introduce"
    } else {
        "I hope you will consider"
    };
    Copy {
        subject: format!("{} for {}", product, c.company),
        body: format!(
            "Hello {} team,\n\n{opening} {why} our {product} from Japan as {context}.\n\n{detail}\n\n{ask}\n\nBest regards,\nMinato Trading",
            c.company
        ),
    }
}
fn validate_copy(subject: &str, body: &str) -> Result<()> {
    if !valid_text(subject, 180)
        || body.trim().is_empty()
        || body.chars().count() > 3000
        || body.contains('\0')
        || ["{{", "}}", "[name]", "[company]", "[your"]
            .iter()
            .any(|x| format!("{subject} {body}").to_lowercase().contains(x))
    {
        return Err("件名・本文の長さと未置換の項目を確認してください".into());
    }
    Ok(())
}
/// The demo has no verified price list, delivery SLA or certificate registry.
/// Save questionable drafts for correction, but never mark them ready.
fn review_issue(w: &Progress) -> &'static str {
    let text = format!("{} {}", w.subject, w.body).to_lowercase();
    let words = text
        .split(|c: char| !c.is_ascii_alphanumeric())
        .filter(|word| !word.is_empty())
        .collect::<Vec<_>>();
    if text.contains(['$', '¥', '￥', '€', '£', '%', '％'])
        || [
            "usd", "eur", "jpy", "gbp", "moq", "discount", "free", "percent",
        ]
        .iter()
        .any(|k| words.contains(k))
    {
        "未確認の価格・割引・最低注文数は記載できません"
    } else if [
        "certified",
        "certification",
        "guarantee",
        "guaranteed",
        "iso",
        "fda",
    ]
    .iter()
    .any(|k| words.contains(k))
    {
        "裏付けのない認証や保証の表現を削除してください"
    } else if words.windows(2).any(|pair| {
        matches!(
            pair,
            [
                "ship"
                    | "ships"
                    | "shipped"
                    | "shipping"
                    | "deliver"
                    | "delivers"
                    | "delivered"
                    | "delivery"
                    | "arrive"
                    | "arrives",
                "in" | "within" | "by" | "tomorrow"
            ] | ["lead", "time"]
                | ["in", "stock"]
        )
    }) || ["納期", "認証済", "保証します"]
        .iter()
        .any(|k| text.contains(k))
        || [
            "day", "days", "week", "weeks", "hour", "hours", "units", "pieces",
        ]
        .iter()
        .any(|k| words.contains(k))
            && text.chars().any(|c| c.is_ascii_digit())
    {
        "未確認の納期・在庫・数量の記載を削除してください"
    } else {
        ""
    }
}
// Older saved workspaces may predate the current approval rules.
fn ready(w: &Progress, a: &analysis::Analysis, review: &str) -> bool {
    w.status == Status::Approved && w.checked && a.issue.is_empty() && review.is_empty()
}
impl Workspace {
    pub fn seed() -> Self {
        let mut s = Self::default();
        s.import(include_str!("../data/leads.csv"))
            .expect("valid fixtures");
        s
    }
    pub fn view(&self, llm: bool) -> Value {
        let mut leads = self
            .leads
            .iter()
            .map(|l| {
                let ai = analyze(&l.info, self.product);
                let mut work = l.progress[self.product as usize].clone();
                let review = review_issue(&work);
                if work.status == Status::Approved && !ready(&work, &ai, review) {
                    work.status = Status::Draft;
                    work.checked = false;
                }
                json!({"id":l.id, "info":l.info, "work":work, "ai":ai, "review":review})
            })
            .collect::<Vec<_>>();
        leads.sort_by_key(|l| std::cmp::Reverse(l["ai"]["score"].as_u64()));
        json!({"revision":self.revision,"product":self.product,"title":self.product.ja(),"leads":leads,"llm":llm})
    }
    fn import(&mut self, raw: &str) -> Result<String> {
        if raw.len() > 200_000 {
            return Err("CSV は 200 KB 以内にしてください".into());
        }
        let mut reader = csv::ReaderBuilder::new()
            .trim(csv::Trim::All)
            .from_reader(raw.as_bytes());
        let headers = reader.headers().map_err(|_| "CSV の形式が不正です")?;
        if !headers.iter().eq([
            "company", "country", "channel", "email", "source", "evidence",
        ]) {
            return Err("テンプレートのヘッダーと列順を確認してください".into());
        }
        let mut added: Vec<Lead> = vec![];
        let mut skip = 0;
        for (n, r) in reader.deserialize::<Company>().enumerate() {
            let mut c = r.map_err(|_| format!("{} 行目の列数を確認してください", n + 2))?;
            c.country.make_ascii_uppercase();
            c.email.make_ascii_lowercase();
            if !valid_text(&c.company, 64)
                || c.country.len() != 2
                || !c.country.chars().all(|s| s.is_ascii_uppercase())
                || !["wholesale", "retail", "hospitality", "other"].contains(&c.channel.as_str())
                || !valid_email(&c.email)
                || !valid_text(&c.source, 180)
                || !valid_text(&c.evidence, 1200)
            {
                return Err(format!(
                    "{} 行目の会社名、国、業種、メールまたは根拠を確認してください",
                    n + 2
                ));
            }
            if self.leads.iter().chain(&added).any(|l| {
                (!c.email.is_empty() && c.email == l.info.email)
                    || (c.company.eq_ignore_ascii_case(&l.info.company)
                        && c.country == l.info.country)
            }) {
                skip += 1;
                continue;
            }
            let id = self.leads.len() + added.len() + 1;
            if id > 150 {
                return Err("デモの上限は合計 150 社です".into());
            }
            added.push(Lead {
                id,
                info: c,
                progress: Default::default(),
            });
        }
        if added.is_empty() && skip == 0 {
            return Err("企業データがありません".into());
        }
        let message = format!("{} 社を追加・重複 {} 件をスキップ", added.len(), skip);
        self.leads.extend(added);
        Ok(message)
    }
    pub fn candidate(&self, id: usize) -> Result<&Company> {
        let l = self
            .leads
            .iter()
            .find(|l| l.id == id)
            .ok_or("企業が見つかりません")?;
        let issue = analyze(&l.info, self.product).issue;
        if !issue.is_empty() {
            return Err(issue);
        }
        if l.progress[self.product as usize].status == Status::Hold {
            return Err("保留を解除してください".into());
        }
        Ok(&l.info)
    }
    pub fn apply(&mut self, req: Request, generated: Option<Copy>) -> Result<String> {
        if req.revision != self.revision {
            return Err("更新が競合しました。再読み込みしてください".into());
        }
        let p = self.product;
        let msg = match req.action {
            Action::Product { product } => {
                self.product = product;
                format!("{} の分析に切り替えました", product.ja())
            }
            Action::Reset => {
                self.leads = Self::seed().leads;
                self.product = Product::Arita;
                "初期データに戻しました".into()
            }
            Action::Import { csv } => self.import(&csv)?,
            Action::Export => return self.export(),
            Action::Print { id } => {
                let lead = self
                    .leads
                    .iter()
                    .find(|l| l.id == id)
                    .ok_or("企業が見つかりません")?;
                let work = &lead.progress[p as usize];
                if !ready(work, &analyze(&lead.info, p), review_issue(work)) {
                    return Err("承認済みの提案だけ印刷できます".into());
                }
                return Ok(String::new());
            }
            action => {
                let id = match &action {
                    Action::Draft { id, .. }
                    | Action::Save { id, .. }
                    | Action::Hold { id }
                    | Action::Restore { id }
                    | Action::Note { id, .. }
                    | Action::Approve { id, .. } => *id,
                    _ => unreachable!(),
                };
                if matches!(
                    action,
                    Action::Draft { .. } | Action::Save { .. } | Action::Approve { .. }
                ) {
                    self.candidate(id)?;
                }
                let l = self
                    .leads
                    .iter_mut()
                    .find(|l| l.id == id)
                    .ok_or("企業が見つかりません")?;
                let w = &mut l.progress[p as usize];
                let event = match action {
                    Action::Draft { style, .. } => {
                        let a = analyze(&l.info, p);
                        let is_cloud = generated.is_some();
                        let copy = generated.unwrap_or_else(|| local_copy(&l.info, p, &a, style));
                        validate_copy(&copy.subject, &copy.body)?;
                        w.subject = copy.subject;
                        w.body = copy.body;
                        w.status = Status::Draft;
                        w.checked = false;
                        w.method = if is_cloud {
                            "LLM"
                        } else {
                            "ローカル提案"
                        }
                        .into();
                        "英文の下書きを作成しました"
                    }
                    Action::Save { subject, body, .. } => {
                        validate_copy(&subject, &body)?;
                        w.subject = subject;
                        w.body = body;
                        w.status = Status::Draft;
                        w.checked = false;
                        w.method = "編集済み".into();
                        "下書きを保存しました"
                    }
                    Action::Approve { confirmed, .. } => {
                        if w.status != Status::Draft || !confirmed {
                            return Err("根拠と文面の確認が必要です".into());
                        }
                        validate_copy(&w.subject, &w.body)?;
                        if !review_issue(w).is_empty() {
                            return Err(review_issue(w).into());
                        }
                        w.status = Status::Approved;
                        w.checked = true;
                        "承認しました。送信は行っていません"
                    }
                    Action::Hold { .. } => {
                        w.status = Status::Hold;
                        w.checked = false;
                        "保留にしました"
                    }
                    Action::Restore { .. } => {
                        if w.status != Status::Hold {
                            return Err("保留中の企業ではありません".into());
                        }
                        w.status = if w.body.is_empty() {
                            Status::New
                        } else {
                            Status::Draft
                        };
                        "保留を解除しました"
                    }
                    Action::Note { notes, due, .. } => {
                        if !valid_date(&due) || notes.chars().count() > 600 {
                            return Err("日付または文字数を確認してください".into());
                        }
                        w.notes = notes;
                        w.due = due;
                        "フォロー情報を保存しました"
                    }
                    _ => unreachable!(),
                };
                if w.events.len() >= 15 {
                    w.events.remove(0);
                }
                w.events.push(event.into());
                event.into()
            }
        };
        self.revision += 1;
        Ok(msg)
    }
    fn export(&self) -> Result<String> {
        let mut out = csv::WriterBuilder::new()
            .terminator(csv::Terminator::CRLF)
            .from_writer(vec![]);
        let mut n = 0;
        out.write_record([
            "商品",
            "企業名",
            "国",
            "メール",
            "スコア",
            "出典",
            "根拠",
            "件名",
            "本文",
            "次回連絡日",
            "メモ",
        ])
        .map_err(|e| e.to_string())?;
        for l in &self.leads {
            let w = &l.progress[self.product as usize];
            let a = analyze(&l.info, self.product);
            if !ready(w, &a, review_issue(w)) {
                continue;
            }
            n += 1;
            out.write_record(
                [
                    self.product.ja(),
                    &l.info.company,
                    &l.info.country,
                    &l.info.email,
                    &a.score.to_string(),
                    &l.info.source,
                    &a.quote,
                    &w.subject,
                    &w.body,
                    &w.due,
                    &w.notes,
                ]
                .into_iter()
                .map(clean_csv),
            )
            .map_err(|e| e.to_string())?;
        }
        if n == 0 {
            return Err("承認済みの提案がありません".into());
        }
        String::from_utf8(out.into_inner().map_err(|e| e.to_string())?).map_err(|e| e.to_string())
    }
}
