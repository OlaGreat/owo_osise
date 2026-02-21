fn hash_pair(left: Field, right: Field) -> Field {
    std::hash::pedersen_hash([left, right])
}

fn merkle_root(mut node: Field, mut index: u32, path: [Field; 20]) -> Field {
    for i in 0..20 {
        let sibling = path[i];
        if (index & 1) == 1 {
            node = hash_pair(sibling, node);
        } else {
            node = hash_pair(node, sibling);
        }
        index = index / 2;
    }
    node
}

fn main(
    batch_id: pub Field,
    recipient: pub Field,
    amount: pub Field,
    root: pub Field,
    nullifier: pub Field,
    witness_index: u32,
    witness_path: [Field; 20],
    secret_salt: Field
) {
    let leaf = std::hash::pedersen_hash([batch_id, recipient, amount, secret_salt]);
    let computed = merkle_root(leaf, witness_index, witness_path);

    assert(computed == root);

    let computed_nullifier = std::hash::pedersen_hash([batch_id, recipient, secret_salt, witness_index as Field]);
    assert(computed_nullifier == nullifier);
}
