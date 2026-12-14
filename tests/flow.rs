use minato::{Action::*, Copy, Product, Request, Style, Workspace};
fn apply(s: &mut Workspace, action: minato::Action) -> minato::Result<String> {
    s.apply(
        Request {
            revision: s.revision,
            action,
        },
        None,
    )
}
fn draft(id: usize) -> minato::Action {
    Draft {
        id,
        style: Style::Catalog,
    }
}
fn approve(id: usize) -> minato::Action {
    Approve {
        id,
        confirmed: true,
    }
}
#[test]
fn evidence_is_an_exact_excerpt_and_score_is_bounded() {
    let mut s = Workspace::seed();
    for p in [Product::Arita, Product::Yame] {
        s.product = p;
        let v = s.view(false);
        for l in v["leads"].as_array().unwrap() {
            let a = &l["ai"];
            assert!(
                l["info"]["evidence"]
                    .as_str()
                    .unwrap()
                    .contains(a["quote"].as_str().unwrap())
            );
            let n: u64 = a["points"]
                .as_array()
                .unwrap()
                .iter()
                .map(|i| i.as_u64().unwrap())
                .sum();
            assert!(n <= 100);
            assert_eq!(n, a["score"]);
        }
    }
}
#[test]
fn high_score_cannot_override_an_opt_out_or_missing_contact() {
    let mut s = Workspace::seed();
    for id in [8, 11, 13] {
        assert!(apply(&mut s, draft(id)).is_err());
    }
    assert_eq!(s.revision, 0);
}
#[test]
fn independent_product_pipelines() {
    let mut s = Workspace::seed();
    apply(&mut s, draft(1)).unwrap();
    apply(&mut s, approve(1)).unwrap();
    let csv = apply(&mut s, Export).unwrap();
    assert!(csv.contains("porcelain") && !csv.contains("Kanso"));
    apply(
        &mut s,
        minato::Action::Product {
            product: Product::Yame,
        },
    )
    .unwrap();
    assert!(apply(&mut s, Export).is_err());
    assert!(
        apply(&mut s, draft(4)).is_err(),
        "tea accessories do not imply tea"
    );
    assert_ne!(s.view(false)["leads"][0]["id"], 1);
    apply(
        &mut s,
        minato::Action::Product {
            product: Product::Arita,
        },
    )
    .unwrap();
    assert_eq!(apply(&mut s, Export).unwrap(), csv);
}
#[test]
fn edited_copy_requires_new_approval() {
    let mut s = Workspace::seed();
    assert!(apply(&mut s, approve(1)).is_err());
    apply(&mut s, draft(1)).unwrap();
    assert!(
        apply(
            &mut s,
            Approve {
                id: 1,
                confirmed: false
            }
        )
        .is_err()
    );
    apply(&mut s, approve(1)).unwrap();
    apply(
        &mut s,
        Save {
            id: 1,
            subject: "A new subject".into(),
            body: "Updated body".into(),
        },
    )
    .unwrap();
    assert!(apply(&mut s, Export).is_err());
    apply(&mut s, approve(1)).unwrap();
    assert!(apply(&mut s, Export).unwrap().contains("Updated body"));
}
#[test]
fn hold_then_restore_never_reapproves() {
    let mut s = Workspace::seed();
    for cmd in [draft(1), approve(1), Hold { id: 1 }, Restore { id: 1 }] {
        apply(&mut s, cmd).unwrap();
    }
    assert!(apply(&mut s, Export).is_err());
}
#[test]
fn import_is_atomic_and_idempotent() {
    let mut s = Workspace::seed();
    let sample = include_str!("../data/example.csv");
    assert!(
        apply(
            &mut s,
            Import {
                csv: format!("{sample}x,bad\n")
            }
        )
        .is_err()
    );
    assert_eq!(s.leads.len(), 14);
    for _ in 0..2 {
        apply(&mut s, Import { csv: sample.into() }).unwrap();
        assert_eq!(s.leads.len(), 16)
    }
}
#[test]
fn csv_escapes_formulas_commas_and_line_breaks() {
    let mut s = Workspace::seed();
    apply(
        &mut s,
        Note {
            id: 1,
            due: "2028-02-29".into(),
            notes: "=SUM(1,2)\n確認".into(),
        },
    )
    .unwrap();
    apply(&mut s, draft(1)).unwrap();
    apply(&mut s, approve(1)).unwrap();
    let out = apply(&mut s, Export).unwrap();
    let mut r = csv::Reader::from_reader(out.as_bytes());
    assert_eq!(
        r.records().next().unwrap().unwrap().get(10),
        Some("'=SUM(1,2)\n確認")
    );
}
#[test]
fn rejects_invalid_dates_and_stale_updates() {
    let mut s = Workspace::seed();
    assert!(
        apply(
            &mut s,
            Note {
                id: 1,
                due: "2027-02-29".into(),
                notes: String::new()
            }
        )
        .is_err()
    );
    apply(&mut s, draft(1)).unwrap();
    assert!(
        s.apply(
            Request {
                revision: 0,
                action: approve(1)
            },
            None
        )
        .is_err()
    );
    assert!(apply(&mut s, Export).is_err());
}
#[test]
fn invalid_generation_preserves_draft() {
    let mut s = Workspace::seed();
    apply(&mut s, draft(1)).unwrap();
    let before = s.view(false);
    assert!(
        s.apply(
            Request {
                revision: 1,
                action: draft(1)
            },
            Some(Copy {
                subject: "Bad".into(),
                body: "[Name]".into()
            })
        )
        .is_err()
    );
    assert_eq!(before, s.view(false));
}
#[test]
fn unverifiable_terms_stay_out_of_approved_exports() {
    let mut s = Workspace::seed();
    for body in [
        "Price is USD 14",
        "We ship within three days",
        "ISO certified",
        "We guarantee this order",
    ] {
        apply(
            &mut s,
            Save {
                id: 1,
                subject: "Arita".into(),
                body: body.into(),
            },
        )
        .unwrap();
        assert!(
            !s.view(false)["leads"][0]["review"]
                .as_str()
                .unwrap()
                .is_empty()
        );
        assert!(apply(&mut s, approve(1)).is_err());
        assert!(apply(&mut s, Export).is_err());
    }
}
#[test]
fn every_eligible_local_draft_is_reviewable() {
    let mut s = Workspace::seed();
    for product in [Product::Arita, Product::Yame] {
        s.product = product;
        for id in 1..=s.leads.len() {
            if s.candidate(id).is_err() {
                continue;
            }
            for style in [Style::Catalog, Style::Sample, Style::Intro] {
                apply(&mut s, Draft { id, style }).unwrap();
                apply(&mut s, approve(id)).unwrap();
            }
        }
    }
}

#[test]
fn evidence_matches_the_product_in_the_quoted_sentence() {
    let mut s = Workspace::seed();
    s.product = Product::Yame;
    s.leads.truncate(1);
    s.leads[0].info.evidence = "Our team stocks tea bowls. We import tea from Japan.".into();
    let v = s.view(false);
    assert_eq!(v["leads"][0]["ai"]["quote"], "We import tea from Japan.");
    for evidence in [
        "Our team stocks tea accessories.",
        "We import green tea sets.",
        "We sell matcha bowls.",
    ] {
        s.leads[0].info.evidence = evidence.into();
        assert!(apply(&mut s, draft(1)).is_err(), "{evidence}");
    }
}

#[test]
fn declined_outreach_takes_precedence_over_buyer_intent() {
    let mut s = Workspace::seed();
    for refusal in [
        "We don't accept unsolicited proposals.",
        "We are NOT accepting new suppliers.",
        "Please don’t   contact us.",
        "No unsolicited offers.",
    ] {
        s.leads[0].info.evidence = format!("Our team imports Japanese porcelain. {refusal}");
        assert!(apply(&mut s, draft(1)).is_err(), "{refusal}");
        let v = s.view(false);
        let row = v["leads"]
            .as_array()
            .unwrap()
            .iter()
            .find(|l| l["id"] == 1)
            .unwrap();
        assert_eq!(row["ai"]["quote"], refusal);
        assert_eq!(row["ai"]["hit"], "");
    }
}

#[test]
fn unrelated_welcome_does_not_imply_supplier_invitation() {
    let mut s = Workspace::seed();
    s.leads[0].info.evidence = "Visitors are welcome. Our porcelain supplier is in Japan.".into();
    apply(&mut s, draft(1)).unwrap();
    assert!(
        !s.leads[0].progress[0]
            .body
            .contains("call for new suppliers")
    );
}

#[test]
fn written_delivery_commitments_cannot_be_approved() {
    let mut s = Workspace::seed();
    for body in [
        "We can deliver within three days.",
        "We deliver in two weeks.",
        "Ships   within one week.",
        "Delivery in April.",
    ] {
        apply(
            &mut s,
            Save {
                id: 1,
                subject: "Arita samples".into(),
                body: body.into(),
            },
        )
        .unwrap();
        assert!(apply(&mut s, approve(1)).is_err(), "{body}");
        assert!(apply(&mut s, Export).is_err());
    }
    apply(
        &mut s,
        Save {
            id: 1,
            subject: "Arita samples".into(),
            body: "Could we discuss your delivery preferences?".into(),
        },
    )
    .unwrap();
    apply(&mut s, approve(1)).unwrap();
}

#[test]
fn a_legacy_approval_cannot_be_printed_as_ready_after_rules_change() {
    let mut s = Workspace::seed();
    apply(&mut s, draft(1)).unwrap();
    apply(&mut s, approve(1)).unwrap();
    s.leads[0].progress[0].body = "We can deliver within three days.".into();
    let row = &s.view(false)["leads"][0];
    assert_eq!(row["work"]["status"], "draft");
    assert_eq!(row["work"]["checked"], false);
    assert!(apply(&mut s, Export).is_err());
}

#[test]
fn explicit_product_rejections_are_not_buyer_evidence() {
    let mut s = Workspace::seed();
    for evidence in [
        "We do not import Japanese porcelain.",
        "We don't stock tableware.",
        "We no longer sell ceramics.",
    ] {
        s.leads[0].info.evidence = evidence.into();
        assert!(apply(&mut s, draft(1)).is_err(), "{evidence}");
    }
}

#[test]
fn printing_requires_current_approval_and_never_mutates_the_workspace() {
    let mut s = Workspace::seed();
    apply(&mut s, draft(1)).unwrap();
    assert!(apply(&mut s, Print { id: 1 }).is_err());
    apply(&mut s, approve(1)).unwrap();
    let revision = s.revision;
    let snapshot = s.view(false);
    apply(&mut s, Print { id: 1 }).unwrap();
    assert_eq!(s.view(false), snapshot);
    apply(&mut s, Hold { id: 1 }).unwrap();
    assert!(
        s.apply(
            Request {
                revision,
                action: Print { id: 1 }
            },
            None
        )
        .is_err()
    );
    assert!(apply(&mut s, Print { id: 1 }).is_err());
}
