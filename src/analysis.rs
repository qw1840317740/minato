//! Small transparent model for buyer intent, independent of product fit.
use crate::{Company, Product};
use serde::Serialize;
use std::collections::{BTreeMap, BTreeSet};
use std::sync::OnceLock;

fn words(s: &str) -> BTreeSet<String> {
    s.split(|c: char| !c.is_ascii_alphabetic())
        .filter(|s| s.len() > 2)
        .map(str::to_ascii_lowercase)
        .collect()
}
struct Model {
    count: BTreeMap<String, [usize; 2]>,
    total: [usize; 2],
}
impl Model {
    fn train() -> Self {
        let mut m = Self {
            count: BTreeMap::new(),
            total: [0; 2],
        };
        for line in include_str!("../data/train.tsv").lines() {
            let (label, s) = line.split_once('\t').unwrap();
            let k = usize::from(label == "1");
            for w in words(s) {
                m.count.entry(w).or_default()[k] += 1;
                m.total[k] += 1;
            }
        }
        m
    }
    // Equal priors, binary term frequencies, Laplace smoothing. This is a
    // ranking feature, not a calibrated estimate of a sale.
    fn intent(&self, tokens: &BTreeSet<String>) -> u8 {
        let prob =
            |count: usize, k: usize| (count + 1) as f64 / (self.total[k] + self.count.len()) as f64;
        let log_odds: f64 = tokens
            .iter()
            .filter_map(|w| self.count.get(w))
            .map(|n| (prob(n[1], 1) / prob(n[0], 0)).ln())
            .sum();
        (20.0 / (1.0 + (-log_odds / 3.0).exp())).round() as u8
    }
}
#[derive(Serialize, Debug)]
pub struct Analysis {
    pub score: u8,
    pub points: [u8; 5],
    pub hit: String,
    pub quote: String,
    pub hit_start: usize,
    pub issue: String,
    pub reason: String,
}
fn normalize(sentence: &str) -> String {
    sentence
        .to_ascii_lowercase()
        .replace('’', "'")
        .replace("don't", "do not")
        .replace("aren't", "are not")
        .replace('-', " ")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}
fn declines(sentence: &str) -> bool {
    let normalized = normalize(sentence);
    [
        "do not accept",
        "no unsolicited",
        "no solicitation",
        "do not contact",
        "no new suppliers",
        "not accepting new suppliers",
        "not accepting unsolicited",
        "opt out",
        "営業お断り",
    ]
    .iter()
    .any(|s| normalized.contains(s))
}

// Return the byte offset of a whole product term, excluding tea utensils.
fn product_offset(sentence: &str, term: &str, product: Product) -> Option<usize> {
    let lower = sentence.to_ascii_lowercase();
    lower.match_indices(term).find_map(|(i, _)| {
        let end = i + term.len();
        let suffix = &lower[end..];
        if lower[..i].ends_with(char::is_alphanumeric) || suffix.starts_with(char::is_alphanumeric)
        {
            return None;
        }
        if product == Product::Yame {
            let next = suffix
                .trim_start_matches([' ', '-'])
                .split(|c: char| !c.is_ascii_alphabetic())
                .next();
            if matches!(
                next,
                Some(
                    "bowl"
                        | "bowls"
                        | "set"
                        | "sets"
                        | "accessory"
                        | "accessories"
                        | "whisk"
                        | "whisks"
                )
            ) {
                return None;
            }
        }
        Some(i)
    })
}
pub fn analyze(c: &Company, p: Product) -> Analysis {
    static MODEL: OnceLock<Model> = OnceLock::new();
    let text = c.evidence.to_ascii_lowercase();
    let tokens = words(&text);
    let terms: &[&str] = match p {
        Product::Arita => &[
            "porcelain",
            "tableware",
            "ceramics",
            "dinnerware",
            "plates",
            "stoneware",
            "bowls",
        ],
        Product::Yame => &["matcha", "green tea", "tea", "sencha"],
    };
    let sentences = c
        .evidence
        .split_inclusive(['.', '!', '?', '。', '！', '？'])
        .map(str::trim);
    let refusal = sentences.clone().find(|s| declines(s));
    // Do not infer buying interest from a negated product description.
    // Conflicting statements about the same category require human review.
    let rejection = sentences.clone().find(|s| {
        let normalized = normalize(s);
        ["do not ", "no longer "].iter().any(|negative| {
            ["import", "stock", "buy", "sell", "source", "carry"]
                .iter()
                .any(|verb| normalized.contains(&format!("{negative}{verb} ")))
        }) && terms
            .iter()
            .any(|term| product_offset(s, term, p).is_some())
    });
    let (hit, quote, offset) = terms
        .iter()
        .find_map(|&term| {
            sentences
                .clone()
                .find_map(|sentence| product_offset(sentence, term, p).map(|i| (term, sentence, i)))
        })
        .unwrap_or(("", c.evidence.trim(), 0));
    let product = if hit.is_empty() || rejection.is_some() {
        0
    } else if matches!(hit, "tea" | "bowls" | "plates" | "stoneware") {
        20
    } else {
        30
    };
    let channel = match c.channel.as_str() {
        "wholesale" => 25,
        "retail" => 20,
        "hospitality" => 12,
        _ => 4,
    };
    let japan = if tokens.contains("japanese") || tokens.contains("japan") {
        15
    } else if tokens.contains("import") || tokens.contains("imported") {
        8
    } else {
        0
    };
    let contact = if c.email.is_empty() { 0 } else { 10 };
    let intent = MODEL.get_or_init(Model::train).intent(&tokens);
    let points = [product, channel, japan, contact, intent];
    let issue = if refusal.is_some() {
        "営業連絡を辞退する記載があります"
    } else if rejection.is_some() {
        "商材の取り扱いに否定的な記載があります"
    } else if contact == 0 {
        "連絡先が未登録です"
    } else if product == 0 {
        "商材に関する記述がありません"
    } else {
        ""
    };
    let reason = if !issue.is_empty() {
        "連絡前に原文と取引条件を確認してください。適合度が高くても、連絡制限を優先します。"
    } else {
        match (product, channel, japan, intent) {
            (0, _, _, _) => "商材との関連を確認できません。取扱商品を再調査してください。",
            (_, 25, 15, 15..) => {
                "日本商材を扱う卸売先です。仕入れへの関心が高く、業務用の提案に適しています。"
            }
            (_, 25, _, _) => {
                "卸売向けの取扱実績があります。まずは品揃えと取引条件を確認しましょう。"
            }
            (_, 20, 15, _) => "日本商材を扱う小売先です。既存の品揃えを補う商品を提案できます。",
            (_, 20, _, _) => "取扱商品に接点があります。小売向けの品揃えを提案できます。",
            _ => "商品との接点はありますが、直接仕入れの可否は確認が必要です。",
        }
    };
    // Show the blocking evidence first. The browser slices original, unescaped UTF-16 text.
    let (hit, quote, offset) = refusal
        .or(rejection)
        .map_or((hit, quote, offset), |s| ("", s, 0));
    Analysis {
        score: points.iter().sum(),
        points,
        hit: hit.into(),
        quote: quote.into(),
        hit_start: quote[..offset].encode_utf16().count(),
        issue: issue.into(),
        reason: reason.into(),
    }
}
