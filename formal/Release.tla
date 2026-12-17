---------------- MODULE Release ----------------
EXTENDS Naturals, FiniteSets
CONSTANT Editions
VARIABLES staged, accepted, built, published, cached, active
vars == <<staged, accepted, built, published, cached, active>>
Init == /\ staged = {} /\ accepted = {} /\ built = {}
        /\ published = 0 /\ cached = {} /\ active = 0
Stage(e) == /\ e \in Editions \ staged /\ staged' = staged \cup {e}
            /\ UNCHANGED <<accepted,built,published,cached,active>>
Accept(e) == /\ e \in staged \ accepted /\ accepted' = accepted \cup {e}
             /\ UNCHANGED <<staged,built,published,cached,active>>
Build(e) == /\ e \in accepted \ built /\ built' = built \cup {e}
            /\ UNCHANGED <<staged,accepted,published,cached,active>>
Publish(e) == /\ e \in built /\ published' = e
              /\ UNCHANGED <<staged,accepted,built,cached,active>>
Install(e) == /\ e = published /\ e # 0 /\ cached' = cached \cup {e}
              /\ UNCHANGED <<staged,accepted,built,published,active>>
Activate(e) == /\ e \in cached /\ active' = e
               /\ UNCHANGED <<staged,accepted,built,published,cached>>
Failure(e) == /\ e \in staged /\ e # active
              /\ UNCHANGED vars
Next == \E e \in Editions: Stage(e) \/ Accept(e) \/ Build(e) \/ Publish(e) \/ Install(e) \/ Activate(e) \/ Failure(e)
Spec == Init /\ [][Next]_vars
Safety == /\ built \subseteq accepted /\ accepted \subseteq staged
          /\ cached \subseteq built /\ published \in built \cup {0}
          /\ active \in cached \cup {0}
=====================================================